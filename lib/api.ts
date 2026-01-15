//1. 프로그램 목록 가져오기(검색 및 필터링 대응): 과목 전체 검색이나 단원별 조회 처리
import { supabase } from '@/lib/supabaseClient'; // Step 0에서 만든 클라이언트
import { Database } from '@/types/database.types';

type Program = Database['public']['Tables']['programs']['Row'];

/** 모든 학습 프로그램 가져오기 (과목/학교급 필터 가능) */
export const getPrograms = async (subject?: string, schoolLevel?: string) => {
  let query = supabase.from('programs').select('*');

  if (subject) query = query.eq('subject', subject);
  if (schoolLevel) query = query.eq('school_level', schoolLevel);

  const { data, error } = await query;
  if (error) throw error;
  return data as Program[];
};

//2. 2. 학급 입장하기 (입장 코드 활용): 학생이 코드를 입력했을 때 해당 반을 찾아 멤버로 추가하는 함수
/** 입장 코드로 학급 가입하기 */
export const joinClassroom = async (studentId: string, inviteCode: string) => {
  // 1. 코드로 해당 반 찾기
  const { data: classroom, error: findError } = await supabase
    .from('classrooms')
    .select('id')
    .eq('invite_code', inviteCode)
    .single();

  if (findError || !classroom) throw new Error('유효하지 않은 입장 코드입니다.');

  // 2. 멤버 테이블에 추가
  const { error: joinError } = await supabase
    .from('classroom_members')
    .insert({ classroom_id: classroom.id, student_id: studentId });

  if (joinError) throw joinError;
  return classroom.id;
};

//3. 학습 로그 저장하기 (JSONB 데이터 활용): 시뮬레이션 결과를 저장할 때 사용
/** 시뮬레이션 학습 결과 저장/업데이트 */
export const saveLearningLog = async (
  studentId: string, 
  programId: string, 
  progress: number, 
  metaData: object
) => {
  const { data, error } = await supabase
    .from('learning_logs')
    .upsert({ 
      student_id: studentId, 
      program_id: programId, 
      progress_percent: progress,
      meta_data: metaData,
      updated_at: new Date().toISOString()
    })
    .select();

  if (error) throw error;
  return data;
};

//4. 단원 트리 가져오기 (통합과학 1 구조): 대단원과 중단원 계층 구조를 한꺼번에 가져와 사이드바 등에 뿌려줄 때 유용
/** 특정 과목의 모든 단원 정보 가져오기 */
export const getUnitHierarchy = async (subject: string) => {
  const { data, error } = await supabase
    .from('units')
    .select('*')
    .eq('subject', subject)
    .order('order_index', { ascending: true });

  if (error) throw error;
  return data;
};

//5. api.ts에 RPC 호출 함수 추가
/** 우리 반의 평균 진도율 데이터 가져오기 (RPC 호출) */
export const getClassAverageProgress = async (classId: string) => {
  const { data, error } = await supabase.rpc('get_class_average_progress', {
    target_class_id: classId
  });

  if (error) throw error;
  return data;
};

/** 현재 로그인한 유저의 프로필 정보 가져오기 */
export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
};

/** 유저 역할에 따른 학급 목록 조회 */
export const getMyClassrooms = async (userId: string, role: 'teacher' | 'student') => {
  if (role === 'teacher') {
    // 선생님: 내가 방장인 반 조회
    return await supabase.from('classrooms').select('*').eq('teacher_id', userId);
  } else {
    // 학생: 내가 멤버로 속한 반 조회 (조인 쿼리)
    return await supabase
      .from('classroom_members')
      .select('classrooms(*)')
      .eq('student_id', userId);
  }
};

/** 특정 학급의 공지사항 목록 가져오기 */
export const getClassNotices = async (classId: string) => {
  const { data, error } = await supabase
    .from('class_notices')
    .select('*')
    .eq('classroom_id', classId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
};

/** 학교 정보와 반 번호로 학생 계정 찾기 */
export const findStudentEmail = async (params: {
  schoolCode: string;
  grade: number;
  classRoom: number;
  number: number;
  name: string;
}) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('email')
    .match({
      school_code: params.schoolCode,
      grade: params.grade,
      class_room: params.classRoom,
      number: params.number,
      name: params.name
    })
    .single();

  if (error) throw new Error('일치하는 학생 정보를 찾을 수 없습니다.');
  return data.email;
};
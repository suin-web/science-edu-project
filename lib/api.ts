import { supabase } from '@/lib/supabaseClient';
import { Database } from '@/types/database.types';

type Program = Database['public']['Tables']['programs']['Row'];

/** [1] 학습 프로그램 관련 */
export const getPrograms = async (subject?: string, schoolLevel?: string) => {
  let query = supabase.from('programs').select('*');
  if (subject) query = query.eq('subject', subject);
  if (schoolLevel) query = query.eq('school_level', schoolLevel);

  const { data, error } = await query;
  if (error) throw error;
  return data as Program[];
};

export const getUnitHierarchy = async (subject: string) => {
  const { data, error } = await supabase
    .from('units')
    .select('*')
    .eq('subject', subject)
    .order('order_index', { ascending: true });

  if (error) throw error;
  return data;
};

/** [2] 학급 및 유저 관리 관련 */
export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
};

export const joinClassroom = async (userId: string, inviteCode: string) => {
  const { data: classroom, error: findError } = await supabase
    .from('classrooms')
    .select('id')
    .eq('invite_code', inviteCode)
    .maybeSingle();

  if (findError || !classroom) throw new Error('유효하지 않은 입장 코드입니다.');

  const { error: joinError } = await supabase
    .from('classroom_members')
    .insert({ classroom_id: classroom.id, student_id: userId });

  if (joinError) throw joinError;
  return classroom.id;
};

/** 유저 역할에 따른 학급 목록 조회 수정 */
export const getMyClassrooms = async (userId: string, role: 'teacher' | 'student') => {
  if (role === 'teacher') {
    const { data, error } = await supabase.from('classrooms').select('*').eq('teacher_id', userId);
    if (error) throw error;
    return data || []; // null일 경우 빈 배열 반환하여 오류 방지
  } else {
    const { data, error } = await supabase
      .from('classroom_members')
      .select('classroom_id, classrooms(*)')
      .eq('student_id', userId);
    
    if (error) throw error;
    // data가 없을 경우 빈 배열을, 있다면 가공된 배열을 반환
    return data ? data.map(item => item.classrooms) : [];
  }
};

/** [3] 공지사항 관련 (DB 스키마 반영) */

/** 전체 공지사항 가져오기 (notices 테이블) */
export const getGlobalNotices = async () => {
  const { data, error } = await supabase
    .from('notices')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
};

/** 학급별 공지사항 가져오기 (class_notices 테이블) */
export const getClassNotices = async (classId: string) => {
  const { data, error } = await supabase
    .from('class_notices')
    .select('*')
    .eq('classroom_id', classId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
};

/** [4] 학습 로그 및 통계 관련 */
export const saveLearningLog = async (userId: string, programId: string, progress: number, metaData: object) => {
  const { data, error } = await supabase
    .from('learning_logs')
    .upsert({ 
      student_id: userId, 
      program_id: programId, 
      progress_percent: progress,
      meta_data: metaData,
      updated_at: new Date().toISOString()
    })
    .select();

  if (error) throw error;
  return data;
};

export const getClassAverageProgress = async (classId: string) => {
  const { data, error } = await supabase.rpc('get_class_average_progress', {
    target_class_id: classId
  });
  if (error) throw error;
  return data;
};

/** 아이디 찾기 함수 */
export const findStudentEmail = async (params: {
  schoolCode: string; grade: string | number; classRoom: string | number; number: string | number; name: string;
}) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('email')
    .match({
      school_code: params.schoolCode,
      grade: params.grade,
      class_room: params.classRoom,
      number: params.number,
      full_name: params.name
    })
    .maybeSingle(); // [수정] 없을 수도 있으니 maybeSingle 사용

  // 1. 진짜 DB 에러가 났는지 확인
  if (error) throw new Error(error.message);

  // 2. [중요] 데이터가 'null'(못 찾음)인지 확인해야 함!
  if (!data) throw new Error('일치하는 학생 정보를 찾을 수 없습니다.');

  // 이제 안전하게 이메일을 꺼낼 수 있음
  return data.email;
};

/** 비밀번호 업데이트 함수 */
export const updatePassword = async (newPassword: string) => {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword
  });

  if (error) throw error;
  return data;
};

/** [5] 문의 게시판 관련 */
/** 문의글 등록 (회원/비회원 공통) */
export const createInquiry = async (inquiryData: {
  user_id?: string;
  title: string;
  content: string;
  is_private: boolean;
  password?: string;
  author_masked_id: string;
}) => {
  const { data, error } = await supabase
    .from('inquiries')
    .insert([inquiryData])
    .select();
  if (error) throw error;
  return data[0];
};

/** 문의글 목록 가져오기 */
export const getInquiries = async () => {
  const { data, error } = await supabase
    .from('inquiries')
    // 💡 [수정] 끝에 profiles(full_name, email)을 추가해서 작성자 정보를 묶어옴!
    .select('id, title, created_at, status, user_id, is_private, author_masked_id')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

/** 특정 문의글 상세 + 답변(댓글)들 한꺼번에 가져오기 */
export const getInquiryDetail = async (id: string) => {
  const inquiry = await supabase
    .from('inquiries')
    .select('*')
    .eq('id', id)
    .maybeSingle();
    
  // 해당 문의글에 달린 답변/재질문 리스트 조회
  const comments = await supabase
    .from('inquiry_comments')
    .select('*')
    .eq('inquiry_id', id)
    .order('created_at', { ascending: true });
  
  return { 
    data: inquiry.data, 
    comments: comments.data || [],
    error: inquiry.error 
  };
};

/** 답변 또는 재질문 등록 (로그인 유저/관리자용) */
export const createInquiryComment = async (commentData: {
  inquiry_id: string;
  user_id: string;
  content: string;
  is_admin: boolean;
}) => {
  const { data, error } = await supabase
    .from('inquiry_comments')
    .insert([commentData])
    .select();
  if (error) throw error;
  return data[0];
};

/** [6] 관리자 기능 */
/** 1. 문의글 상태 변경 및 답변 등록 */
export const answerInquiry = async (inquiryId: string, commentData: {
  user_id: string;
  content: string;
}) => {
  // 답변 등록
  const { error: commentError } = await supabase
    .from('inquiry_comments')
    .insert([{ ...commentData, is_admin: true }]);

  if (commentError) throw commentError;

  // 문의글 상태를 'answered'로 변경
  const { error: statusError } = await supabase
    .from('inquiries')
    .update({ status: 'answered' })
    .eq('id', inquiryId);

  if (statusError) throw statusError;
};

/** 2. 전체 공지사항 등록 */
export const createGlobalNotice = async (noticeData: {
  title: string;
  content: string;
  category: string;
}) => {
  const { data, error } = await supabase
    .from('notices')
    .insert([noticeData])
    .select();
    
  if (error) throw error;
  return data[0];
};

/** 3. 프로그램 등록 */
export const createProgram = async (programData: {
  title: string;
  description: string;
  subject: string;
  school_level: 'middle' | 'high';
  thumbnail_url?: string;
  unit_id?: string;
}) => {
  const { data, error } = await supabase
    .from('programs')
    .insert([programData])
    .select();
    
  if (error) throw error;
  return data[0];
};

/** 과목별 단원 목록 가져오기 */
export const getUnitsBySubject = async (subject: string) => {
  const { data, error } = await supabase
    .from('units')
    .select('id, title, level')
    .eq('subject', subject)
    .order('order_index', { ascending: true });

  if (error) throw error;
  return data;
};

/** 4. 통계 데이터 가져오기 */
export const getAdminDashboardStats = async () => {
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
  const isoOneMonthAgo = oneMonthAgo.toISOString();

  // 답변 대기 문의 수 (pending)
  const { count: pendingInquiries } = await supabase
    .from('inquiries')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'pending');

  // 가입자 통계 (profiles)
  const { count: totalStudents } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('role', 'student');

  const { count: monthNewStudents } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('role', 'student')
    .gte('created_at', isoOneMonthAgo);

  // 접속자 통계 (user_access_logs) - 테이블 생성 후 작동
  const { count: totalAccess } = await supabase
    .from('user_access_logs')
    .select('*', { count: 'exact', head: true });

  const { count: monthAccess } = await supabase
    .from('user_access_logs')
    .select('*', { count: 'exact', head: true })
    .gte('accessed_at', isoOneMonthAgo);

  return {
    pendingInquiries: pendingInquiries || 0,
    totalStudents: totalStudents || 0,
    monthNewStudents: monthNewStudents || 0,
    totalAccess: totalAccess || 0,
    monthAccess: monthAccess || 0,
  };
};

/** 5. 공지사항 관리 */
// 공지사항 등록
export const createNotice = async (noticeData: {
  title: string;
  content: string;
  is_important?: boolean; // 필독 공지 여부
}) => {
  const { data, error } = await supabase
    .from('notices')
    .insert([noticeData])
    .select();

  if (error) throw error;
  return data[0];
};

// 공지사항 목록 가져오기 (최신순)
export const getNotices = async () => {
  const { data, error } = await supabase
    .from('notices')
    .select('*')
    .order('is_important', { ascending: false }) // 중요 공지 먼저
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
};

/** [6] 선생님 기능 */
/** 학급 공지사항 등록 (선생님용) */
export const createClassNotice = async (noticeData: {
  classroom_id: string;
  title: string;
  content: string;
  author_id: string;
}) => {
  const { data, error } = await supabase
    .from('class_notices')
    .insert([noticeData])
    .select();
    
  if (error) throw error;
  return data[0];
};

/** [7] 회원 탈퇴 및 관리 */
/** 이메일 중복 체크: 가입 시 이미 존재하는 이메일인지 확인 */
export const checkEmailExists = async (email: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('email')
    .eq('email', email)
    .maybeSingle(); // 결과가 없어도 에러를 던지지 않고 null 반환

  if (error) throw error;
  return !!data; // 데이터가 존재하면 true, 없으면 false 반환
};

/** 회원 정보 수정: 프로필 데이터 업데이트 */
export const updateUserProfile = async (userId: string, updates: {
  full_name?: string;
  school_name?: string;
  school_code?: string;
  grade?: string | number;
  class_room?: string | number;
  number?: string | number;
}) => {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select();

  if (error) throw error;
  return data[0];
};
/** 회원 탈퇴 처리: 프로필 정보 삭제 및 로그아웃 */
export const deleteUserProfile = async (userId: string) => {
  // 1. 프로필 정보 삭제
  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('id', userId);

  if (error) throw error;

  // 2. 로그아웃 처리
  await supabase.auth.signOut();
};
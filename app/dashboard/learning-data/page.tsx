'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Trophy, Users, Star, ArrowLeft, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile } from '@/lib/api';

export default function LearningDataPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  // 데이터 상태 관리
  const [completionRate, setCompletionRate] = useState(0); 
  const [classRank, setClassRank] = useState(0); 
  const [totalClassMembers, setTotalClassMembers] = useState(0);
  const [recentLabs, setRecentLabs] = useState<any[]>([]);
  const [userName, setUserName] = useState('');
  const [currentBadge, setCurrentBadge] = useState<any>(null);

  useEffect(() => {
    fetchLearningData();
  }, []);

  const fetchLearningData = async () => {
    try {
      setLoading(true);
      // 1. 세션 확인
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setLoading(false);
        return;
      }

      const userId = session.user.id;

      // 2. [속도 최적화] 병렬 처리를 통해 모든 기초 데이터를 동시에 호출
      // maybeSingle()을 사용하여 데이터가 없어도 에러 없이 빠르게 다음으로 넘어감
      const [profileRes, memberRes, logsRes] = await Promise.all([
        supabase.from('profiles').select('full_name').eq('id', userId).maybeSingle(),
        supabase.from('classroom_members').select('classroom_id').eq('student_id', userId).maybeSingle(),
        supabase.from('learning_logs').select('student_id, progress_percent, created_at, programs(title, category)')
      ]);

      // 사용자 이름 설정
      setUserName(profileRes.data?.full_name || '학생');

      // 3. 반 정보가 있는 경우에만 순위 및 멤버 데이터 처리
      if (memberRes.data) {
        const classId = memberRes.data.classroom_id;
        
        // 반 멤버 정보와 배지 정보를 병렬로 호출하여 시간 단축
        const { data: members } = await supabase
          .from('classroom_members')
          .select('student_id')
          .eq('classroom_id', classId);

        if (members && logsRes.data) {
          setTotalClassMembers(members.length);

          // 4. 실시간 순위 계산
          const scores = members.map(m => {
            const studentLogs = logsRes.data.filter(log => log.student_id === m.student_id);
            const avg = studentLogs.length > 0 
              ? studentLogs.reduce((acc, curr) => acc + curr.progress_percent, 0) / studentLogs.length 
              : 0;
            return { id: m.student_id, avg };
          });

          scores.sort((a, b) => b.avg - a.avg);
          const myRank = scores.findIndex(s => s.id === userId) + 1;
          const myScore = scores.find(s => s.id === userId)?.avg || 0;

          setClassRank(myRank > 0 ? myRank : 1);
          setCompletionRate(Math.round(myScore));

          // 5. 내 최근 기록 필터링
          const myLogs = logsRes.data.filter(log => log.student_id === userId);
          setRecentLabs(myLogs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 4));

          // 6. 배지 정보 연동 (수행률 기준 ID 1~10)
          const badgeId = Math.min(Math.floor(myScore / 10) + 1, 10);
          const { data: badgeData } = await supabase
            .from('badges')
            .select('id, name, description, image_url')
            .eq('id', badgeId)
            .maybeSingle(); // 데이터 부재 시 대기 방지
          
          if (badgeData) setCurrentBadge(badgeData);
        }
      } else {
        // 소속 반이 없는 경우 기본값 처리
        setTotalClassMembers(1);
        setClassRank(1);
      }
    } catch (error) {
      console.error('데이터 로드 실패:', error);
    } finally {
      // 어떤 상황에서도 로딩 상태가 해제되도록 보장
      setLoading(false);
    }
  };

  // 다음 등급까지의 남은 진도율 계산 로직
  const nextTarget = (Math.floor(completionRate / 10) + 1) * 10;
  const clampedTarget = nextTarget > 100 ? 100 : nextTarget;
  const remainingInStep = clampedTarget - completionRate;
  const progressInStep = 100 - (remainingInStep * 10);

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center font-sans">
      <div className="w-10 h-10 border-4 border-gray-200 border-t-black rounded-full animate-spin mb-4"></div>
      <p className="font-bold text-gray-400 italic">데이터를 분석 중입니다...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12 px-6 text-black font-sans">
      <div className="max-w-5xl mx-auto">
        
        {/* 헤더 */}
        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase mb-3 text-black">나의 학습 리포트</h1>
            <p className="text-gray-600 font-bold text-lg">{userName} 님의 성취도 리포트입니다.</p>
          </div>
          <button onClick={() => router.back()} className="flex items-center gap-2 text-base font-black text-gray-400 hover:text-black transition-all pb-1">
            <ArrowLeft size={18} /> 돌아가기
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10 text-black">
          {/* 배지 카드 */}
          <div className="bg-white p-10 rounded-[45px] shadow-sm border border-gray-100 col-span-2">
            <div className="flex items-center gap-8 mb-10">
              <div className="w-28 h-28 bg-gray-50 rounded-full flex items-center justify-center shadow-inner overflow-hidden border border-gray-100">
                {currentBadge?.image_url ? (
                  <img src={currentBadge.image_url} alt="배지" className="w-full h-full object-cover" />
                ) : (
                  <Trophy size={56} className="text-gray-200" />
                )}
              </div>
              <div>
                <span className="text-sm font-black text-gray-400 uppercase tracking-widest mb-2 block font-sans">현재 등급</span>
                <h2 className="text-2xl font-black text-black mb-1 font-sans">
                  레벨 {currentBadge?.id || Math.floor(completionRate / 10) + 1}: {currentBadge?.name || '탐구자'}
                </h2>
                <p className="text-sm font-bold text-gray-500 leading-tight font-sans">
                  {currentBadge?.description || '학습을 통해 새로운 배지를 획득해보세요!'}
                </p>
              </div>
            </div>
            
            <div className="space-y-6">
              <div className="flex justify-between text-base font-bold font-sans">
                <span className="text-gray-500 font-black">다음 등급까지 남은 진도</span>
                <span className="text-black font-black">{remainingInStep}%</span>
              </div>
              <div className="w-full h-5 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-black transition-all duration-1000" 
                  style={{ width: `${progressInStep}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* 순위 카드 */}
          <div className="bg-black p-10 rounded-[45px] shadow-xl text-white flex flex-col justify-between">
            <div>
              <Users size={32} className="text-sci-blue mb-6" />
              <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-3 font-sans text-black">우리 반 순위</h3>
              <p className="text-7xl font-black italic tracking-tighter">#{classRank}</p>
            </div>
            <button 
              onClick={() => router.push('/dashboard/class-space')} 
              className="w-full bg-white text-black py-5 rounded-3xl font-black text-lg uppercase mt-8 hover:bg-gray-100 transition-all shadow-lg active:scale-95 font-sans"
            >
              학급 공간 가기
            </button>
          </div>
        </div>

        {/* 최근 기록 */}
        <div className="bg-white p-10 rounded-[45px] shadow-sm border border-gray-100 text-black">
          <h3 className="text-lg font-black text-black uppercase mb-10 flex items-center gap-2 font-sans">
            <Star size={20} className="text-yellow-500" /> 최근 수행한 프로그램
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-sans">
            {recentLabs.length > 0 ? recentLabs.map((log, i) => (
              <div key={i} className="p-7 bg-gray-50 rounded-[35px] flex justify-between items-center border border-transparent hover:border-gray-200 hover:bg-white hover:shadow-md transition-all group">
                <div>
                  <p className="text-xs font-black text-sci-blue mb-2 uppercase tracking-wider">{log.programs?.category || '과학 활동'}</p>
                  <p className="font-bold text-lg text-gray-800">{log.programs?.title || `실험 데이터 #${i+1}`}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-400 mb-2">{new Date(log.created_at).toLocaleDateString()}</p>
                  <p className="text-sm font-black bg-white px-3 py-1.5 rounded-xl border border-gray-100 shadow-sm">진도 {log.progress_percent}%</p>
                </div>
              </div>
            )) : (
              <div className="col-span-2 text-center py-16 bg-gray-50 rounded-[40px] border-2 border-dashed border-gray-200 text-gray-400 font-bold text-base">
                학습 데이터가 없습니다. 학습을 시작하면 이곳에 기록됩니다!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
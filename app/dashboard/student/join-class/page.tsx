'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Hash, ArrowLeft, CheckCircle2, Search } from 'lucide-react'; // hash를 Hash로 수정
import { supabase } from '@/lib/supabaseClient';

export default function JoinClassPage() {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });

  const handleJoinClass = async () => {
    if (inviteCode.length < 6) {
      return setStatus({ type: 'error', message: '6자리 초대 코드를 정확히 입력해주세요.' });
    }

    setLoading(true);
    setStatus({ type: null, message: '' });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('로그인이 필요합니다.');

      const userId = session.user.id;

      // 1. 입력한 코드로 학급 찾기 (maybeSingle로 406 에러 방지)
      const { data: classroom, error: searchError } = await supabase
        .from('classrooms')
        .select('id, name')
        .eq('invite_code', inviteCode.toUpperCase())
        .maybeSingle(); 

      if (searchError || !classroom) {
        throw new Error('해당 코드로 등록된 학급을 찾을 수 없습니다.');
      }

      // 2. 이미 가입된 반인지 확인
      const { data: existingMember } = await supabase
        .from('classroom_members')
        .select('classroom_id')
        .eq('classroom_id', classroom.id)
        .eq('student_id', userId)
        .maybeSingle();

      if (existingMember) {
        throw new Error('이미 이 학급에 참여 중입니다.');
      }

      // 3. 학급 멤버로 추가
      const { error: joinError } = await supabase
        .from('classroom_members')
        .insert([{
          classroom_id: classroom.id,
          student_id: userId
        }]);

      if (joinError) throw joinError;

      setStatus({ type: 'success', message: `[${classroom.name}] 학급 참여에 성공했습니다!` });
      
      // 성공 시 이동
      setTimeout(() => {
        router.push('/dashboard/class-space');
      }, 1500);

    } catch (error: any) {
      // 403 에러 등 권한 문제 발생 시 메시지 처리
      setStatus({ type: 'error', message: error.message || '참여 권한이 없거나 오류가 발생했습니다.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-32 pb-12 px-6 flex flex-col items-center font-sans text-black">
      <div className="max-w-md w-full">
        
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-400 font-black hover:text-black transition-all mb-8">
          <ArrowLeft size={18} /> 돌아가기
        </button>

        <div className="bg-white p-10 rounded-[45px] shadow-xl border border-gray-100 text-center">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
            <Hash size={36} className="text-gray-200" /> {/* Hash 아이콘 적용 */}
          </div>
          
          <h1 className="text-3xl font-black tracking-tighter mb-2 uppercase">학급 참여하기</h1>
          <p className="text-gray-500 font-bold mb-10 leading-tight">선생님께 받은 6자리 초대 코드를<br/>아래에 입력해 주세요.</p>

          <div className="space-y-6">
            <input 
              type="text" 
              maxLength={6}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="CODE12"
              className="w-full p-6 bg-gray-50 rounded-[30px] border-none focus:ring-4 focus:ring-black text-center text-3xl font-black tracking-[0.5em] placeholder:text-gray-200 uppercase transition-all"
            />

            {status.type && (
              <div className={`p-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 ${
                status.type === 'success' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
              }`}>
                {status.type === 'success' && <CheckCircle2 size={16} />}
                {status.message}
              </div>
            )}

            <button 
              onClick={handleJoinClass}
              disabled={loading || inviteCode.length < 6}
              className="w-full py-6 bg-white text-black border-2 border-black rounded-[30px] font-black text-xl uppercase hover:bg-black hover:text-white transition-all active:scale-95 disabled:bg-gray-100 disabled:border-gray-200 disabled:text-gray-400 shadow-lg"
            >
              {loading ? '코드 확인 중...' : '학급 입장하기'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
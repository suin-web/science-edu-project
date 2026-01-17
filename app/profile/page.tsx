'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile, updateUserProfile, updatePassword } from '@/lib/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isPasswordVerified, setIsPasswordVerified] = useState(false); // 비밀번호 확인 여부
  const [currentPassword, setCurrentPassword] = useState(''); // 기존 비밀번호 입력값
  const [formData, setFormData] = useState<any>({});
  
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push('/login');
      const data = await getUserProfile(session.user.id);
      setProfile(data);
      setFormData(data);
    };
    fetchProfile();
  }, [router]);

  // 기존 비밀번호 확인 로직
  const handleVerifyPassword = async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email: profile.email,
      password: currentPassword,
    });

    if (error) {
      alert('비밀번호가 일치하지 않습니다. 다시 확인해주세요.');
    } else {
      setIsPasswordVerified(true);
      alert('본인 확인이 완료되었습니다. 정보를 수정할 수 있습니다.');
    }
  };

  const handleUpdate = async () => {
    try {
      await updateUserProfile(profile.id, {
        full_name: formData.full_name,
        school_name: formData.school_name,
        grade: formData.grade,
        class_room: formData.class_room,
        number: formData.number
      });

      if (newPassword) {
        if (newPassword !== confirmPassword) {
          return alert('새 비밀번호가 일치하지 않습니다.');
        }
        await updatePassword(newPassword);
      }

      alert('정보가 성공적으로 수정되었습니다.');
      setIsEditing(false);
      setIsPasswordVerified(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      window.location.reload(); 
    } catch (err) { 
      alert('수정 중 오류가 발생했습니다.');
    }
  };

  if (!profile) return <div className="pt-32 text-center font-bold text-black">데이터 로딩 중...</div>;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-6 flex justify-center text-black">
      <div className="max-w-md w-full bg-white p-10 rounded-[40px] shadow-xl border border-gray-100">
        <h2 className="text-2xl font-black mb-10 text-center tracking-tight">내 정보 관리</h2>
        
        <div className="space-y-6">
          {/* 이름 */}
          <div className="space-y-1">
            <label className="text-[10px] font-black ml-1 uppercase opacity-50 text-black">이름</label>
            <input 
              type="text" 
              disabled={!isPasswordVerified} 
              value={formData.full_name || ''} 
              onChange={e => setFormData({...formData, full_name: e.target.value})}
              className={`w-full p-4 rounded-2xl border outline-none font-bold text-sm transition-all ${
                isPasswordVerified ? 'bg-white border-sci-blue ring-2 ring-sci-blue/10' : 'bg-gray-50 border-transparent opacity-70'
              }`}
            />
          </div>

          {/* 이메일 */}
          <div className="space-y-1">
            <label className="text-[10px] font-black ml-1 uppercase opacity-50 text-black">이메일 (아이디)</label>
            <input type="text" disabled value={profile.email || ''} className="w-full p-4 rounded-2xl bg-gray-50 border-transparent font-bold text-sm opacity-70" />
          </div>

          {/* 학교명 */}
          <div className="space-y-1">
            <label className="text-[10px] font-black ml-1 uppercase opacity-50 text-black">학교명</label>
            <input 
              type="text" 
              disabled={!isPasswordVerified} 
              value={formData.school_name || ''}
              onChange={e => setFormData({...formData, school_name: e.target.value})}
              className={`w-full p-4 rounded-2xl border outline-none font-bold text-sm transition-all ${
                isPasswordVerified ? 'bg-white border-sci-blue ring-2 ring-sci-blue/10' : 'bg-gray-50 border-transparent opacity-70'
              }`}
            />
          </div>

          {/* 본인 확인 (비밀번호 입력창) */}
          {isEditing && !isPasswordVerified && (
            <div className="pt-6 space-y-4 border-t border-gray-100 bg-blue-50/50 p-6 rounded-3xl">
              <p className="text-[10px] font-black text-sci-blue uppercase tracking-widest text-center">정보 수정을 위해 현재 비밀번호를 입력해주세요</p>
              <input 
                type="password" 
                placeholder="현재 비밀번호 입력"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                className="w-full p-4 rounded-2xl border border-sci-blue/20 bg-white font-bold text-sm outline-none focus:ring-2 focus:ring-sci-blue/10"
              />
              <button 
                onClick={handleVerifyPassword}
                className="w-full bg-sci-blue text-white py-3 rounded-xl font-black text-xs shadow-md hover:brightness-110 transition-all"
              >
                비밀번호 확인
              </button>
            </div>
          )}

          {/* 비밀번호 변경 (본인 확인 후에만 노출) */}
          {isPasswordVerified && (
            <div className="pt-6 space-y-4 border-t border-gray-100">
              <p className="text-[10px] font-black text-sci-blue uppercase tracking-widest">비밀번호 변경 (선택)</p>
              <input 
                type="password" placeholder="새 비밀번호 입력" value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="w-full p-4 rounded-2xl border border-sci-blue/20 bg-white font-bold text-sm outline-none"
              />
              <input 
                type="password" placeholder="새 비밀번호 다시 입력" value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="w-full p-4 rounded-2xl border border-sci-blue/20 bg-white font-bold text-sm outline-none"
              />
            </div>
          )}

          {/* 학생 정보 */}
          {profile.role === 'student' && (
            <div className="flex gap-2">
               <div className="flex-1">
                <label className="text-[10px] font-black ml-1 uppercase opacity-50 text-black">학년</label>
                <input type="text" disabled={!isPasswordVerified} value={formData.grade || ''} onChange={e => setFormData({...formData, grade: e.target.value})} className={`w-full p-4 rounded-2xl border text-center font-bold text-sm ${isPasswordVerified ? 'bg-white' : 'bg-gray-50'}`} />
               </div>
               <div className="flex-1">
                <label className="text-[10px] font-black ml-1 uppercase opacity-50 text-black">반</label>
                <input type="text" disabled={!isPasswordVerified} value={formData.class_room || ''} onChange={e => setFormData({...formData, class_room: e.target.value})} className={`w-full p-4 rounded-2xl border text-center font-bold text-sm ${isPasswordVerified ? 'bg-white' : 'bg-gray-50'}`} />
               </div>
               <div className="flex-1">
                <label className="text-[10px] font-black ml-1 uppercase opacity-50 text-black">번호</label>
                <input type="text" disabled={!isPasswordVerified} value={formData.number || ''} onChange={e => setFormData({...formData, number: e.target.value})} className={`w-full p-4 rounded-2xl border text-center font-bold text-sm ${isPasswordVerified ? 'bg-white' : 'bg-gray-50'}`} />
               </div>
            </div>
          )}

          {/* 하단 버튼 */}
          {!isPasswordVerified ? (
            <button 
              onClick={() => setIsEditing(true)} 
              className="w-full bg-[#111827] text-white py-4 rounded-2xl font-black mt-4 shadow-lg hover:bg-black active:scale-95 transition-all"
            >
              정보 수정하기
            </button>
          ) : (
            <div className="flex gap-2 pt-4">
              <button onClick={() => { setIsEditing(false); setIsPasswordVerified(false); }} className="flex-1 bg-gray-100 text-gray-500 py-4 rounded-2xl font-black">취소</button>
              <button onClick={handleUpdate} className="flex-[2] bg-black text-white py-4 rounded-2xl font-black shadow-lg">변경사항 저장</button>
            </div>
          )}

          <div className="mt-8 text-center pt-6 border-t border-gray-100">
            <Link href="/settings/delete-account" className="text-[10px] text-gray-400 font-bold hover:text-red-500 underline uppercase tracking-widest transition-colors">
              회원 탈퇴하기
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
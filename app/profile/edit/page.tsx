'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile, updateUserProfile } from '@/lib/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ProfileEditPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState<any>({
    full_name: '',
    school_name: '',
    school_code: '', // 학교 코드 상태 추가
    grade: '',
    class_room: '',
    number: '',
    role: ''
  });

  // 학교 검색 관련 상태
  const [schoolSearchKeyword, setSchoolSearchKeyword] = useState('');
  const [schoolResults, setSchoolResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push('/login');
      
      try {
        const data = await getUserProfile(session.user.id);
        setFormData(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  // 학교 검색 함수 (가입 페이지와 동일 로직)
  const searchSchool = async () => {
    if (!schoolSearchKeyword.trim()) return alert('학교 이름을 입력하세요.');
    setIsSearching(true);
    const API_KEY = "51b47f6a75cccfa0fc8a128a820d0ac0"; 
    const url = `https://www.career.go.kr/cnet/openapi/getOpenApi?apiKey=${API_KEY}&svcType=api&svcCode=SCHOOL&contentType=json&gubun=high_list&searchSchulNm=${schoolSearchKeyword}`;
    try {
      const response = await fetch(url);
      const data = await response.json();
      const results = data.dataSearch?.content || [];
      setSchoolResults(results);
      setShowResults(true);
    } catch (error) {
      alert("학교 정보를 가져오는데 실패했습니다.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSchool = (name: string, code: string) => {
    setFormData({ ...formData, school_name: name, school_code: code });
    setShowResults(false);
    setSchoolSearchKeyword('');
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      await updateUserProfile(session.user.id, {
        full_name: formData.full_name,
        school_name: formData.school_name,
        school_code: formData.school_code, // 코드도 함께 업데이트
        grade: formData.grade,
        class_room: formData.class_room,
        number: formData.number
      });
      alert('성공적으로 수정되었습니다.');
      router.push('/profile');
    } catch (err) {
      alert('수정 중 오류가 발생했습니다.');
    }
  };

  if (loading) return <div className="pt-32 text-center font-bold">불러오는 중...</div>;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-6 flex justify-center">
      <div className="max-w-md w-full bg-white p-10 rounded-[40px] shadow-xl border border-gray-100">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-black italic tracking-tighter text-black">EDIT PROFILE</h2>
          <p className="text-xs font-bold text-gray-400 uppercase mt-1">회원 정보 수정</p>
        </div>

        <form onSubmit={handleUpdate} className="space-y-5">
          {/* 이름 수정 */}
          <div className="space-y-1">
            <label className="text-[10px] font-black text-black ml-1 uppercase opacity-50">Full Name</label>
            <input 
              type="text" required value={formData.full_name} 
              onChange={e => setFormData({...formData, full_name: e.target.value})}
              className="w-full p-4 rounded-2xl border-2 border-gray-50 bg-gray-50 focus:bg-white focus:border-sci-blue outline-none font-bold text-sm text-black transition-all"
            />
          </div>

          {/* 학교 수정 (검색 기능 포함) */}
          <div className="space-y-1 relative">
            <label className="text-[10px] font-black text-black ml-1 uppercase opacity-50">School</label>
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="학교명 검색"
                value={schoolSearchKeyword}
                onChange={e => setSchoolSearchKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), searchSchool())}
                className="flex-1 p-4 rounded-2xl border-2 border-gray-50 bg-gray-50 focus:bg-white focus:border-sci-blue outline-none font-bold text-sm text-black transition-all"
              />
              <button 
                type="button" 
                onClick={searchSchool}
                disabled={isSearching}
                className="px-4 bg-[#111827] text-white rounded-2xl font-bold text-xs shadow-md active:scale-95"
              >
                검색
              </button>
            </div>
            
            {/* 학교 검색 결과 드롭다운 */}
            {showResults && schoolResults.length > 0 && (
              <div className="absolute z-20 w-full mt-2 bg-white border border-gray-100 rounded-2xl shadow-2xl max-h-48 overflow-y-auto">
                {schoolResults.map((school: any, idx: number) => (
                  <div 
                    key={idx} 
                    onClick={() => handleSelectSchool(school.schoolName, school.link)} 
                    className="p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-none text-left"
                  >
                    <p className="font-bold text-xs text-black">{school.schoolName}</p>
                    <p className="text-[10px] text-gray-400">{school.adress}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-2 ml-1">
              <span className="text-[10px] text-sci-blue font-black uppercase">현재 설정: </span>
              <span className="text-[10px] text-black font-bold">{formData.school_name}</span>
            </div>
          </div>

          {/* 학생 전용 정보 수정 */}
          {formData.role === 'student' && (
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-[10px] font-black text-black ml-1 uppercase text-center block opacity-50">Grade</label>
                <input type="text" value={formData.grade || ''} onChange={e => setFormData({...formData, grade: e.target.value})} className="w-full p-4 rounded-2xl border-2 border-gray-50 bg-gray-50 focus:bg-white focus:border-sci-blue outline-none font-bold text-sm text-black text-center" />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-black text-black ml-1 uppercase text-center block opacity-50">Class</label>
                <input type="text" value={formData.class_room || ''} onChange={e => setFormData({...formData, class_room: e.target.value})} className="w-full p-4 rounded-2xl border-2 border-gray-50 bg-gray-50 focus:bg-white focus:border-sci-blue outline-none font-bold text-sm text-black text-center" />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-black text-black ml-1 uppercase text-center block opacity-50">No.</label>
                <input type="text" value={formData.number || ''} onChange={e => setFormData({...formData, number: e.target.value})} className="w-full p-4 rounded-2xl border-2 border-gray-50 bg-gray-50 focus:bg-white focus:border-sci-blue outline-none font-bold text-sm text-black text-center" />
              </div>
            </div>
          )}

          <div className="pt-6 space-y-3">
            <button type="submit" className="w-full bg-[#111827] text-white py-5 rounded-2xl font-black shadow-lg hover:bg-black active:scale-95 transition-all uppercase tracking-widest">
              Save Changes
            </button>
            <button type="button" onClick={() => router.back()} className="w-full py-2 text-gray-400 font-bold text-xs hover:text-black transition-colors uppercase tracking-widest">
              Cancel
            </button>
          </div>
        </form>

        <div className="mt-12 pt-6 border-t border-gray-100 text-center">
          <Link 
            href="/settings/delete-account" 
            className="text-[10px] text-gray-400 font-bold hover:text-red-500 underline uppercase tracking-tighter transition-colors"
          >
            회원 탈퇴를 원하시나요?
          </Link>
        </div>
      </div>
    </div>
  );
}
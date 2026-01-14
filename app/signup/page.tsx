'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link'; // Link 추가
import { supabase } from '@/lib/supabaseClient';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [studentId, setStudentId] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  
  const [schoolSearchKeyword, setSchoolSearchKeyword] = useState('');
  const [schoolResults, setSchoolResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const searchSchool = async () => {
    if (!schoolSearchKeyword.trim()) return alert('학교 이름을 입력하세요.');
    setIsSearching(true);
    const API_KEY = "발급받은_키를_여기에_넣으세요"; 
    const url = `https://www.career.go.kr/cnet/openapi/getOpenApi?apiKey=${API_KEY}&svcType=api&svcCode=SCHOOL&contentType=json&gubun=high_list&searchSchulNm=${schoolSearchKeyword}`;

    try {
      const response = await fetch(url);
      const data = await response.json();
      const results = data.dataSearch?.content || [];
      setSchoolResults(results);
      setShowResults(true);
    } catch (error) {
      console.error("학교 검색 실패:", error);
      alert("학교 정보를 가져오는데 실패했습니다.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSchool = (name: string, code: string) => {
    setSchoolName(name);
    setSchoolCode(code);
    setShowResults(false);
    setSchoolSearchKeyword('');
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolCode) return alert('학교 검색을 통해 학교를 선택해주세요.');
    
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } }
      });

      if (authError) throw authError;

      if (authData.user) {
        const { error: profileError } = await supabase.from('profiles').update({ 
          role, 
          school_name: schoolName,
          school_code: schoolCode, 
          student_id: studentId,
          email: email 
        }).eq('id', authData.user.id);

        if (profileError) throw profileError;
        alert('인증 메일이 발송되었습니다. 이메일 확인 후 로그인해주세요!');
        router.push('/login');
      }
    } catch (error: any) {
      alert(error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-6 py-12">
      <div className="max-w-md w-full bg-white rounded-[30px] shadow-xl p-10 border border-gray-100">
        {/* 상단 로고 섹션 추가 */}
        <div className="text-center mb-10">
          <Link href="/" className="inline-block border-2 border-black text-black font-black p-1 text-xs leading-none mb-6">
            SCIENCE<br/>LAB
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">회원가입</h1>
        </div>
        
        <form onSubmit={handleSignup} className="space-y-4">
          <div className="flex gap-2 p-1 bg-gray-100 rounded-2xl mb-2">
            {['student', 'teacher'].map((r) => (
              <button key={r} type="button" onClick={() => setRole(r as any)} 
                className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all ${role === r ? 'bg-white text-sci-blue shadow-sm' : 'text-gray-400'}`}>
                {r === 'student' ? '학생' : '교사'}
              </button>
            ))}
          </div>

          <input type="text" placeholder="실명" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" required />
          
          <div className="relative">
            <div className="flex gap-2">
              <input type="text" placeholder="학교명 검색" value={schoolSearchKeyword} onChange={(e) => setSchoolSearchKeyword(e.target.value)} 
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), searchSchool())}
                className="flex-1 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" />
              <button type="button" onClick={searchSchool} disabled={isSearching} className="px-6 bg-sci-blue text-white rounded-2xl font-bold text-sm">
                {isSearching ? '...' : '검색'}
              </button>
            </div>
            
            {showResults && schoolResults.length > 0 && (
              <div className="absolute z-10 w-full mt-2 bg-white border border-gray-100 rounded-2xl shadow-2xl max-h-60 overflow-y-auto">
                {schoolResults.map((school: any, idx: number) => (
                  <div key={idx} onClick={() => handleSelectSchool(school.schoolName, school.link)} 
                    className="p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-none text-left">
                    <p className="font-bold text-sm text-gray-800">{school.schoolName}</p>
                    <p className="text-xs text-gray-400">{school.adress}</p>
                  </div>
                ))}
              </div>
            )}
            
            {schoolName && (
              <div className="mt-2 ml-1 text-left">
                <span className="text-xs text-sci-blue font-bold">선택됨: {schoolName}</span>
              </div>
            )}
          </div>

          <input type="text" placeholder="학번(ex.0101)" value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" required />
          <input type="email" placeholder="이메일 주소" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" required />
          <input type="password" placeholder="비밀번호 (6자 이상)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" required />

          <button type="submit" className="w-full bg-[#111827] text-white py-4 rounded-2xl font-bold mt-4 shadow-lg active:scale-95 transition-all">
            회원가입 완료
          </button>
        </form>

        <div className="mt-8 text-center text-sm">
          <Link href="/login" className="text-gray-400 font-bold hover:underline">
            로그인 페이지로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
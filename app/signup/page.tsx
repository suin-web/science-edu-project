'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';
import { checkEmailExists } from '@/lib/api';

export default function SignupPage() {
  const router = useRouter();

  // [상태 관리]
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [grade, setGrade] = useState('');
  const [classRoom, setClassRoom] = useState('');
  const [number, setNumber] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [isEmailChecked, setIsEmailChecked] = useState(false);

  // [학교 검색 상태]
  const [schoolSearchKeyword, setSchoolSearchKeyword] = useState('');
  const [schoolResults, setSchoolResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // [함수: 학교 검색]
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

  // [함수: 학교 선택]
  const handleSelectSchool = (name: string, code: string) => {
    setSchoolName(name);
    setSchoolCode(code);
    setShowResults(false);
    setSchoolSearchKeyword('');
  };

  // [함수: 이메일 중복 확인]
  const handleCheckEmail = async () => {
    if (!email || !email.includes('@')) return alert('올바른 이메일 형식을 입력해 주세요.');
    try {
      const exists = await checkEmailExists(email);
      if (exists) {
        alert('이미 사용 중인 이메일입니다.');
        setIsEmailChecked(false);
      } else {
        alert('사용 가능한 이메일입니다!');
        setIsEmailChecked(true);
      }
    } catch (err) { 
      alert('중복 확인 중 오류가 발생했습니다.'); 
    }
  };

  // [함수: 회원가입 제출]
  const handleSignup = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!isEmailChecked) return alert('이메일 중복 확인을 먼저 해주세요.');
  if (!schoolCode) return alert('학교 검색을 통해 학교를 선택해주세요.');

  try {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email, 
      password, 
      options: { data: { full_name: fullName } }
    });

    if (authError) throw authError;

    if (authData.user) {
      // .update 대신 .upsert를 사용해서 권한(role)을 확실하게 저장해!
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({ 
          id: authData.user.id, // ID를 명시해서 정확한 위치에 저장
          role: role, // 'teacher' 또는 'student'가 정확히 들어감
          full_name: fullName,
          school_name: schoolName, 
          school_code: schoolCode, 
          grade: role === 'student' ? grade : null,
          class_room: role === 'student' ? classRoom : null,
          number: role === 'student' ? number : null,
          email: email 
        });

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
        <div className="text-center mb-10">
          {/* [수정] 텍스트 로고 -> 이미지 로고 */}
          <Link href="/" className="inline-block mb-6">
            <Image 
              src="/SCIIT.png" 
              alt="SCIIT Logo" 
              width={120} 
              height={50} 
              className="h-12 w-auto object-contain mx-auto"
              priority
            />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tighter">회원가입</h1>
        </div>
        
        <form onSubmit={handleSignup} className="space-y-4">
          {/* 역할 선택 (학생/교사) */}
          <div className="flex gap-2 p-1 bg-gray-100 rounded-2xl mb-2">
            {['student', 'teacher'].map((r) => (
              <button 
                key={r} 
                type="button" 
                onClick={() => setRole(r as any)} 
                className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all ${
                  role === r ? 'bg-white text-[#111827] shadow-sm' : 'text-gray-400'
                }`}
              >
                {r === 'student' ? '학생' : '교사'}
              </button>
            ))}
          </div>

          {/* 실명 입력 */}
          <input 
            type="text" 
            placeholder="실명" 
            value={fullName} 
            onChange={(e) => setFullName(e.target.value)} 
            className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:ring-2 focus:ring-[#111827] transition-all" 
            required 
          />
          
          {/* 학교 검색 섹션 */}
          <div className="relative">
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="학교명 검색" 
                value={schoolSearchKeyword} 
                onChange={(e) => setSchoolSearchKeyword(e.target.value)} 
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), searchSchool())} 
                className="flex-1 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:ring-2 focus:ring-[#111827] transition-all" 
              />
              <button 
                type="button" 
                onClick={searchSchool} 
                disabled={isSearching} 
                className="px-6 bg-[#111827] text-white rounded-2xl font-bold text-sm shadow-md active:scale-95 transition-all whitespace-nowrap"
              >
                검색
              </button>
            </div>
            
            {showResults && schoolResults.length > 0 && (
              <div className="absolute z-10 w-full mt-2 bg-white border border-gray-100 rounded-2xl shadow-2xl max-h-60 overflow-y-auto">
                {schoolResults.map((school: any, idx: number) => (
                  <div 
                    key={idx} 
                    onClick={() => handleSelectSchool(school.schoolName, school.link)} 
                    className="p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-none text-left"
                  >
                    <p className="font-bold text-sm text-gray-800">{school.schoolName}</p>
                    <p className="text-xs text-gray-400">{school.adress}</p>
                  </div>
                ))}
              </div>
            )}
            {schoolName && (
              <div className="mt-2 ml-1 text-left">
                <span className="text-xs text-[#111827] font-bold">선택됨: {schoolName}</span>
              </div>
            )}
          </div>

          {/* 학생 정보 (학년/반/번호) */}
          {role === 'student' && (
            <div className="flex gap-2 w-full">
              <input 
                type="text" 
                placeholder="학년" 
                value={grade} 
                onChange={(e) => setGrade(e.target.value)} 
                className="w-1/3 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:ring-2 focus:ring-[#111827] transition-all" 
                required 
              />
              <input 
                type="text" 
                placeholder="반" 
                value={classRoom} 
                onChange={(e) => setClassRoom(e.target.value)} 
                className="w-1/3 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:ring-2 focus:ring-[#111827] transition-all" 
                required 
              />
              <input 
                type="text" 
                placeholder="번호" 
                value={number} 
                onChange={(e) => setNumber(e.target.value)} 
                className="w-1/3 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:ring-2 focus:ring-[#111827] transition-all" 
                required 
              />
            </div>
          )}

          {/* 이메일 및 중복확인 */}
          <div className="flex gap-2">
            <input 
              type="email" 
              placeholder="이메일 주소 (아이디)" 
              value={email} 
              onChange={(e) => { setEmail(e.target.value); setIsEmailChecked(false); }} 
              className="flex-1 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:ring-2 focus:ring-[#111827] transition-all" 
              required 
            />
            <button 
              type="button" 
              onClick={handleCheckEmail}
              className={`px-4 rounded-2xl font-bold text-xs shadow-md active:scale-95 transition-all whitespace-nowrap ${
                isEmailChecked ? 'bg-green-500 text-white' : 'bg-[#111827] text-white'
              }`}
            >
              {isEmailChecked ? '완료' : '중복확인'}
            </button>
          </div>

          {/* 비밀번호 */}
          <input 
            type="password" 
            placeholder="비밀번호 (6자 이상)" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:ring-2 focus:ring-[#111827] transition-all" 
            required 
          />

          {/* 회원가입 제출 버튼 */}
          <button 
            type="submit" 
            disabled={!isEmailChecked}
            className={`w-full py-4 rounded-2xl font-bold mt-4 shadow-xl active:scale-95 transition-all ${
              isEmailChecked ? 'bg-[#111827] text-white' : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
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
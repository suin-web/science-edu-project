'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';

export default function FindIdPage() {
  const [fullName, setFullName] = useState('');
  const [grade, setGrade] = useState('');
  const [classRoom, setClassRoom] = useState('');
  const [number, setNumber] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [foundEmail, setFoundEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [schoolSearchKeyword, setSchoolSearchKeyword] = useState('');
  const [schoolResults, setSchoolResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);

  const searchSchool = async () => {
    if (!schoolSearchKeyword.trim()) return alert('학교 이름을 입력하세요.');
    const API_KEY = "51b47f6a75cccfa0fc8a128a820d0ac0";
    const url = `https://www.career.go.kr/cnet/openapi/getOpenApi?apiKey=${API_KEY}&svcType=api&svcCode=SCHOOL&contentType=json&gubun=high_list&searchSchulNm=${schoolSearchKeyword}`;
    try {
      const res = await fetch(url);
      const data = await res.json();
      setSchoolResults(data.dataSearch?.content || []);
      setShowResults(true);
    } catch (err) { alert("검색 실패"); }
  };

  const handleSelectSchool = (name: string, code: string) => {
    setSchoolName(name);
    setSchoolCode(code);
    setShowResults(false);
  };

  const handleFindId = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolCode) return alert('학교를 검색하여 선택해주세요.');
    setLoading(true);
    setErrorMsg('');
    try {
      const { data, error } = await supabase.from('profiles').select('email').eq('school_code', schoolCode).eq('grade', grade).eq('class_room', classRoom).eq('number', number).eq('full_name', fullName).maybeSingle();
      if (error || !data) throw new Error('정보가 일치하지 않습니다.');
      const [local, domain] = data.email.split('@');
      setFoundEmail(`${local.slice(0, 3)}***@${domain}`);
    } catch (error: any) { setErrorMsg(error.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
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
          <h1 className="text-2xl font-bold text-gray-900">아이디 찾기</h1>
        </div>
        
        {!foundEmail ? (
          <form onSubmit={handleFindId} className="space-y-4">
            <div className="relative">
              <div className="flex gap-2">
                <input type="text" placeholder="학교 검색" value={schoolSearchKeyword} onChange={(e) => setSchoolSearchKeyword(e.target.value)} className="flex-1 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" />
                <button type="button" onClick={searchSchool} className="px-4 bg-sci-blue text-white rounded-2xl font-bold text-xs">검색</button>
              </div>
              {showResults && schoolResults.length > 0 && (
                <div className="absolute z-10 w-full mt-2 bg-white border border-gray-100 rounded-2xl shadow-xl max-h-48 overflow-y-auto">
                  {schoolResults.map((s: any, idx: number) => (
                    <div key={idx} onClick={() => handleSelectSchool(s.schoolName, s.link)} className="p-3 hover:bg-gray-50 cursor-pointer text-sm text-left">
                      <p className="font-bold">{s.schoolName}</p>
                      <p className="text-xs text-gray-400">{s.adress}</p>
                    </div>
                  ))}
                </div>
              )}
              {schoolName && <p className="text-[10px] text-sci-blue font-bold mt-1 text-left">선택됨: {schoolName}</p>}
            </div>

            <input type="text" placeholder="가입자 실명" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" required />
            
            {/* 레이아웃 수정: 너비 비율 고정 */}
            <div className="flex gap-2 w-full">
              <input type="text" placeholder="학년" value={grade} onChange={(e) => setGrade(e.target.value)} className="w-1/3 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" required />
              <input type="text" placeholder="반" value={classRoom} onChange={(e) => setClassRoom(e.target.value)} className="w-1/3 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" required />
              <input type="text" placeholder="번호" value={number} onChange={(e) => setNumber(e.target.value)} className="w-1/3 p-4 rounded-2xl bg-gray-50 border border-gray-100 outline-none focus:border-sci-blue transition-all" required />
            </div>
            
            {errorMsg && <p className="text-red-500 text-xs font-bold text-center">{errorMsg}</p>}
            <button type="submit" disabled={loading} className="w-full bg-[#111827] text-white py-4 rounded-2xl font-bold hover:bg-black transition-all">아이디 찾기</button>
          </form>
        ) : (
          <div className="text-center space-y-6">
            <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100 font-bold text-sci-blue text-center">{foundEmail}</div>
            <Link href="/login" className="block w-full bg-[#111827] text-white py-4 rounded-2xl font-bold">로그인하기</Link>
          </div>
        )}
        <div className="mt-10 text-center"><Link href="/login" className="text-sm text-gray-400 font-bold hover:underline">로그인 페이지로 돌아가기</Link></div>
      </div>
    </div>
  );
}
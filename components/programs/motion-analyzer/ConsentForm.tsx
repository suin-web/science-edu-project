'use client';

import React from 'react';

// 부모 컴포넌트에서 받을 함수(Props)의 타입을 정의합니다.
interface ConsentFormProps {
  onConsent: () => void;
  onCancel: () => void;
}

export default function ConsentForm({ onConsent, onCancel }: ConsentFormProps) {
  return (
    <div className="w-full max-w-2xl mx-auto p-8 bg-white rounded-3xl shadow-xl border border-gray-100 flex flex-col gap-10 animate-fade-in-up">
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="w-20 h-20 flex items-center justify-center bg-blue-100 text-blue-600 rounded-full">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
          </svg>
        </div>
        <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">카메라 사용 동의가 필요해요</h2>
        <p className="text-lg text-gray-600 max-w-md">
          물체의 움직임을 실시간으로 추적하기 위해 브라우저의 카메라 권한이 필요합니다. 동의하시면 카메라를 활성화하고 타겟을 지정할 수 있습니다.
        </p>
      </div>

      <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 space-y-3">
        <h4 className="font-semibold text-gray-800">잠깐! 확인해 주세요</h4>
        <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
          <li>수집된 영상은 로컬 브라우저에서만 처리되며 서버로 전송되지 않습니다.</li>
          <li>실험이 끝나면 카메라 연결은 즉시 끊어집니다.</li>
          <li>밝은 단색 배경과 대비되는 색상의 물체를 사용하면 더 정확한 측정이 가능합니다.</li>
        </ul>
      </div>

      <div className="flex gap-4 pt-4">
        <button 
          onClick={onCancel}
          className="flex-1 px-6 py-3.5 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
        >
          취소
        </button>
        <button 
          onClick={onConsent}
          className="flex-1 px-6 py-3.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
        >
          확인 및 카메라 켜기
        </button>
      </div>
    </div>
  );
}
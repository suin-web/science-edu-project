import React, { useState, useRef, useEffect } from 'react';

interface RecipeQuestProps {
  dnaSequence: string;
  onComplete: () => void;
}

export default function RecipeQuest({ dnaSequence, onComplete }: RecipeQuestProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isError, setIsError] = useState(false);
  const [decoded, setDecoded] = useState<string[]>([]);
  
  // 힌트 상태 관리 (처음엔 false라 안 보임)
  const [showHint, setShowHint] = useState(false);

  // 스크롤 박스를 제어하기 위한 이름표(ref)
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const currentBase = dnaSequence[currentIndex];

  // 커서가 이동할 때마다 스크롤도 같이 따라가도록 하는 기능 (선택 사항)
  useEffect(() => {
    if (scrollContainerRef.current) {
      const activeElement = scrollContainerRef.current.children[currentIndex] as HTMLElement;
      if (activeElement) {
        // 현재 맞추고 있는 블록이 화면 중앙에 오도록 스크롤 이동
        activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [currentIndex]);

  const handleBaseClick = (selectedBase: string) => {
    let correctBase = '';
    if (currentBase === 'A') correctBase = 'T';
    else if (currentBase === 'T') correctBase = 'A';
    else if (currentBase === 'G') correctBase = 'C';
    else if (currentBase === 'C') correctBase = 'G';

    if (selectedBase === correctBase) {
      setDecoded([...decoded, correctBase]);
      
      if (currentIndex + 1 >= dnaSequence.length) {
        setTimeout(onComplete, 500);
      } else {
        setCurrentIndex(currentIndex + 1);
      }
    } else {
      setIsError(true);
      setTimeout(() => setIsError(false), 3000);
    }
  };

  return (
    <div className="w-full max-w-3xl bg-white/90 p-8 rounded-xl shadow-lg border-4 border-amber-800/30 flex flex-col items-center">
      <h2 className="text-2xl font-bold text-amber-900 mb-2">미션 1: 레시피 암호 해독</h2>
      
      <p className="text-gray-600 mb-4 text-center">
        DNA의 짝꿍 염기를 눌러서 암호를 완성하세요!<br/>
      </p>

      {/* --- 💡 힌트 버튼 영역 --- */}
<div className="mb-6 h-8"> 
        {!showHint ? (
          <button 
            // [수정] 힌트를 켜고, 3초(3000ms) 뒤에 다시 끄도록 설정
            onClick={() => {
              setShowHint(true);
              setTimeout(() => setShowHint(false), 3000); 
            }}
            className="text-sm bg-amber-200 text-amber-800 px-3 py-1 rounded-full hover:bg-amber-300 transition-colors font-bold flex items-center gap-1"
          >
            💡 힌트 보기
          </button>
        ) : (
          <span className="text-sm text-amber-700 bg-amber-100 px-3 py-1 rounded font-bold animate-fade-in">
            (A ↔ T, G ↔ C)
          </span>
        )}
      </div>

      {/* --- 1. 진행 상황판 (DNA 두 가닥 모양) --- */}
      {/* [수정된 부분] 
         1. justify-center 삭제 -> 내용이 길어도 왼쪽부터 차례대로 나열됨
         2. px-4 -> 양옆 여백을 주어 첫 번째 아이템이 벽에 붙지 않게 함
      */}
      <div 
        ref={scrollContainerRef}
        className="flex gap-2 mb-10 overflow-x-auto w-full p-4 border-x-2 border-amber-100/50 scrollbar-hide"
      >
        {dnaSequence.split('').map((base, index) => (
          <div key={index} className="flex flex-col gap-1 w-10 shrink-0 items-center"> {/* shrink-0: 공간 부족해도 찌그러지지 않음 */}
            
            {/* 위쪽: 사장님의 원본 DNA */}
            <div className={`w-10 h-12 flex items-center justify-center rounded-lg font-bold text-white shadow-md text-lg
              ${base === 'A' ? 'bg-red-400' : base === 'T' ? 'bg-blue-400' : base === 'G' ? 'bg-green-400' : 'bg-yellow-400'}
            `}>
              {base}
            </div>
            
            {/* 연결선 (수소 결합) */}
            <div className={`h-6 w-1 transition-colors duration-300 ${index < currentIndex ? 'bg-amber-400' : 'bg-gray-200'}`}></div>

            {/* 아래쪽: 내가 맞추고 있는 DNA */}
            <div className={`w-10 h-12 flex items-center justify-center rounded-lg font-bold border-2 transition-all duration-300
              ${index === currentIndex ? 'border-amber-600 bg-amber-100 scale-110 shadow-lg ring-2 ring-amber-300' : 'border-gray-200 bg-gray-50'}
              ${index < currentIndex ? 'text-gray-800 font-bold bg-white border-amber-200' : 'text-gray-300'}
            `}>
              {decoded[index] || '?'}
            </div>
          </div>
        ))}
      </div>

      {/* --- 2. 입력 버튼 (A, T, G, C) --- */}
      <div className={`grid grid-cols-4 gap-4 w-full max-w-md transition-transform ${isError ? 'animate-shake' : ''}`}>
        {['A', 'T', 'G', 'C'].map((base) => (
          <button
            key={base}
            onClick={() => handleBaseClick(base)}
            className={`
              h-20 rounded-2xl text-3xl font-black shadow-lg border-b-4 transition-all active:translate-y-1 active:border-b-0
              ${base === 'A' ? 'bg-red-50 text-red-500 border-red-200 hover:bg-red-100' : ''}
              ${base === 'T' ? 'bg-blue-50 text-blue-500 border-blue-200 hover:bg-blue-100' : ''}
              ${base === 'G' ? 'bg-green-50 text-green-500 border-green-200 hover:bg-green-100' : ''}
              ${base === 'C' ? 'bg-yellow-50 text-yellow-500 border-yellow-200 hover:bg-yellow-100' : ''}
            `}
          >
            {base}
          </button>
        ))}
      </div>

      {/* 오답 메시지 */}
      {isError && (
        <div className="mt-6 text-red-500 font-bold animate-bounce bg-red-50 px-4 py-2 rounded-lg border border-red-200">
          앗! 상보적인 염기가 아니에요. (힌트를 확인해보세요!)
        </div>
      )}
    </div>
  );
}
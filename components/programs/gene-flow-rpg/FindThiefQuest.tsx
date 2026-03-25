import React, { useState } from 'react';
import { Search, CheckCircle, User } from 'lucide-react';

interface FindThiefQuestProps {
  dnaSequence: string;
  rnaSequence: string;
  onComplete: () => void;
}

export default function FindThiefQuest({ dnaSequence, rnaSequence, onComplete }: FindThiefQuestProps) {
  const [foundIndices, setFoundIndices] = useState<number[]>([]);
  const [phase, setPhase] = useState<'searching' | 'quiz' | 'done'>('searching');
  const [errorIndex, setErrorIndex] = useState<number | null>(null);
  const [clickError, setClickError] = useState(false);

  const [quizAnswer, setQuizAnswer] = useState<{ from: string; to: string }>({ from: '', to: '' });
  const [quizError, setQuizError] = useState(false);

  const diffIndices = dnaSequence.split('').reduce((acc, base, idx) => {
    if (base !== rnaSequence[idx]) acc.push(idx);
    return acc;
  }, [] as number[]);

  const handleBlockClick = (index: number) => {
    if (phase !== 'searching') return;
    if (foundIndices.includes(index)) return;

    if (diffIndices.includes(index)) {
      const newFound = [...foundIndices, index];
      setFoundIndices(newFound);

      if (newFound.length === diffIndices.length) {
        setTimeout(() => setPhase('quiz'), 500);
      }
    } else {
      setErrorIndex(index);
      setClickError(true);
      // --- 오답 피드백 지속 시간 조절 (현재 1.5초) ---
      setTimeout(() => {
        setErrorIndex(null);
        setClickError(false);
      }, 2000); 
    }
  };

  const checkQuiz = () => {
    if (quizAnswer.from === 'T' && quizAnswer.to === 'U') {
      setPhase('done');
    } else {
      setQuizError(true);
      // --- 퀴즈 오답 메시지 지속 시간 조절 (현재 2.5초) ---
      setTimeout(() => setQuizError(false), 2500);
    }
  };

  return (
    <div className="w-full max-w-4xl bg-white/90 p-8 rounded-xl shadow-lg border-4 border-amber-800/30 flex flex-col items-center animate-fade-in relative">
      
      <h2 className="text-2xl font-bold text-amber-900 mb-2 flex items-center gap-2">
        <Search className="w-6 h-6" />
        미션 2: 범인의 흔적 찾기
      </h2>
      
      {phase === 'searching' && (
        <div className="bg-amber-50 p-4 rounded-lg border border-amber-200 text-center mb-6 max-w-2xl relative">
           <p className="text-gray-700 font-medium">
             아래 두 줄에서 같은 세로줄의 알파벳끼리 비교해서 <span className="text-red-600 font-bold bg-red-100 px-1 rounded">다른 알파벳</span>을 모두 찾아주세요.
             <br/>(총 <span className="font-bold text-amber-600">{diffIndices.length}개</span>)
           </p>
           {clickError && (
             <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 bg-red-600 text-white text-sm px-3 py-1 rounded-full shadow-lg animate-bounce font-bold whitespace-nowrap z-50">
               다시 생각해보세요! 두 알파벳이 같지 않나요?
             </div>
           )}
        </div>
      )}

      {/* --- 비교 게임 영역 --- */}
      <div className="w-full border-x-2 border-amber-100/50 mb-6 relative bg-white/30 rounded-lg shadow-inner flex overflow-hidden">
        
        {/* [수정 포인트 1] 왼쪽 고정 라벨 영역 - 스크롤 영역 밖으로 완전히 분리 */}
        <div className="flex flex-col gap-2 pt-10 pb-4 z-30 bg-[#fdfaf5] pr-6 pl-4 border-r-2 border-amber-100 shadow-[4px_0_10px_rgba(0,0,0,0.05)] shrink-0">
          <div className="h-12 flex items-center font-bold text-gray-500 text-sm whitespace-nowrap">해석한 레시피</div>
          <div className="h-12 flex items-center font-bold text-red-500 text-sm whitespace-nowrap">도둑의 쪽지</div>
        </div>

        {/* [수정 포인트 2] 실제 스크롤되는 영역 - 패딩 제거 및 여백 조정 */}
        <div className="overflow-x-auto flex-1 p-4 pt-10 scrollbar-hide">
          <div className="flex gap-3 min-w-max">
            {dnaSequence.split('').map((dnaBase, index) => {
              const rnaBase = rnaSequence[index];
              const isFound = foundIndices.includes(index);
              const isError = errorIndex === index;

              return (
                <div 
                  key={index} 
                  onClick={() => handleBlockClick(index)}
                  className={`
                    flex flex-col gap-2 cursor-pointer transition-all duration-200 rounded-lg p-1 group relative z-10
                    ${isFound ? 'bg-green-100 ring-2 ring-green-400' : 'hover:bg-gray-100/50'}
                    ${isError ? 'animate-shake bg-red-100' : ''}
                  `}
                >
                  <div className={`
                    w-10 h-12 flex items-center justify-center rounded font-bold text-lg border-2
                    ${isFound ? 'border-green-300 text-gray-500 bg-white' : 'border-gray-200 bg-white text-gray-600'}
                  `}>
                    {dnaBase}
                  </div>

                  <div className={`
                    w-10 h-12 flex items-center justify-center rounded font-bold text-lg border-2 shadow-sm
                    ${isFound ? 'bg-red-500 text-white border-red-600 font-black' : 'bg-gray-50 border-gray-300 text-gray-800'}
                  `}>
                    {rnaBase}
                  </div>

                  {isFound && (
                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-white rounded-full p-0.5 shadow-md z-20">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* --- 퀴즈 단계 --- */}
      {phase === 'quiz' && (
        <div className="w-full animate-slide-up bg-amber-50 border-2 border-amber-200 p-6 rounded-xl flex flex-col items-center text-center">
          <h3 className="text-lg font-bold text-amber-900 mb-4">증거 분석 퀴즈</h3>
          <p className="text-gray-800 mb-6 text-lg leading-relaxed">
             "사장님의 레시피를 해석한 것과 달리<br/>
             도둑의 쪽지에는 
             <span className={`mx-2 inline-block px-3 py-1 rounded-lg border-2 font-bold ${quizAnswer.from ? 'bg-white border-amber-500 text-amber-900' : 'bg-gray-200 border-gray-300 text-gray-400'}`}>
                {quizAnswer.from || '?'}
             </span>
             가 
             <span className={`mx-2 inline-block px-3 py-1 rounded-lg border-2 font-bold ${quizAnswer.to ? 'bg-white border-amber-500 text-amber-900' : 'bg-gray-200 border-gray-300 text-gray-400'}`}>
                {quizAnswer.to || '?'}
             </span>
             로 바뀌어 있어요."
          </p>

          <div className="flex gap-2 mb-6">
            {['A', 'T', 'G', 'C', 'U'].map(base => (
              <button
                key={base}
                onClick={() => {
                    if (!quizAnswer.from) setQuizAnswer({ ...quizAnswer, from: base });
                    else if (!quizAnswer.to) setQuizAnswer({ ...quizAnswer, to: base });
                }}
                className="w-10 h-10 rounded-full bg-white border-2 border-amber-200 text-amber-800 font-bold hover:bg-amber-100 shadow-sm"
              >
                {base}
              </button>
            ))}
             <button
                onClick={() => setQuizAnswer({ from: '', to: '' })}
                className="px-3 h-10 rounded-full bg-gray-200 text-gray-600 text-sm font-bold hover:bg-gray-300 ml-2"
              >
                지우기
              </button>
          </div>

          <button
            onClick={checkQuiz}
            className={`px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-lg transition-transform hover:scale-105 ${quizError ? 'animate-shake bg-red-600' : ''}`}
          >
            정답 확인
          </button>
          
          {quizError && (
            <p className="text-red-500 font-bold mt-3 animate-bounce">
              다시 생각해보세요! (힌트: 아까 찾은 다른 부분을 떠올려보세요)
            </p>
          )}
        </div>
      )}

      {/* --- 완료 단계 --- */}
      {phase === 'done' && (
        <div className="w-full animate-slide-up bg-green-50 border-2 border-green-200 p-6 rounded-xl flex flex-col items-center text-center">
          <div className="flex items-center gap-2 text-green-700 font-bold text-xl mb-2">
            <CheckCircle className="w-8 h-8" />
            증거 확보 완료!
          </div>
          <p className="text-gray-700 mb-6 leading-relaxed">
            "맞아요! <span className="font-bold text-blue-600">T</span>가 
            <span className="font-bold text-red-600"> U</span>로 바뀌어 있어요.<br/>
            이렇게 약간 다른 단서가 증거가 될 수 있는지<br/>
            사장님께 이야기를 들어봅시다!"
          </p>
          <button
            onClick={onComplete}
            className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold shadow-lg flex items-center gap-2 transition-transform hover:scale-105"
          >
            <User className="w-5 h-5" />
            사장님 부르기
          </button>
        </div>
      )}

    </div>
  );
}
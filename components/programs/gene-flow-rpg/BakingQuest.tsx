import React, { useState } from 'react';
import { ChefHat, Check, ArrowRight } from 'lucide-react';

interface BakingQuestProps {
  rnaSequence: string;
  codonTable: { codon: string; name: string; type: string }[];
  onComplete: () => void;
}

export default function BakingQuest({ rnaSequence, codonTable, onComplete }: BakingQuestProps) {
  const codons = rnaSequence.match(/.{1,3}/g) || [];

  const [currentStep, setCurrentStep] = useState(0);
  const [addedIngredients, setAddedIngredients] = useState<string[]>([]);
  const [isError, setIsError] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const currentCodon = codons[currentStep];

  const handleIngredientClick = (name: string, type: string, validCodons: string[]) => {
    if (isFinished) return;

    if (validCodons.includes(currentCodon)) {
      const newIngredients = [...addedIngredients, name];
      setAddedIngredients(newIngredients);

      if (type === 'stop') {
        setIsFinished(true);
      } else {
        setCurrentStep(currentStep + 1);
      }
    } else {
      setIsError(true);
      setTimeout(() => setIsError(false), 3000);
    }
  };

  const renderBtnContent = (name: string, cod: string[]) => (
    <div className="flex flex-col items-center justify-center gap-0.5 leading-tight w-full">
        <div className="text-[15px] text-gray-500 font-mono tracking-tighter uppercase opacity-80 mb-0.5">
            {cod.map(c => <div key={c}>{c}</div>)}
        </div>
        <div className="text-sm font-bold break-keep text-amber-900">{name}</div>
    </div>
  );

  // [수정 1] 버튼이 상하좌우 칸에 꽉 차도록 h-full, w-full 적용 및 flex 구조 최적화
  const btnClass = (isActive: boolean) => `
    w-full h-full min-h-[50px] flex flex-col items-center justify-center p-1 border border-gray-200 rounded hover:bg-amber-100 transition-colors shadow-sm text-center
    ${isActive ? 'cursor-pointer active:scale-95 active:bg-amber-300 bg-white' : 'cursor-default opacity-50 bg-gray-50'}
  `;

  return (
    <div className="w-full max-w-6xl bg-white/95 p-4 rounded-xl shadow-lg border-4 border-amber-800/30 flex flex-col items-center animate-fade-in h-[750px] overflow-hidden relative">
      
      <div className="shrink-0 text-center mb-2">
        <h2 className="text-xl font-bold text-amber-900 flex items-center justify-center gap-2">
            <ChefHat className="w-6 h-6" />
            미션 3: 레시피대로 쿠키 굽기
        </h2>
        <p className="text-gray-500 text-xs">
            표에서 암호(코돈)를 찾아 클릭하세요! (버튼 안에 코돈이 적혀있어요)
        </p>
      </div>

      {/* --- 1. 주문서 (RNA 스트립) --- */}
      <div className="w-full overflow-x-auto p-2 bg-amber-50 rounded-lg border-2 border-amber-200 mb-3 flex justify-center gap-1.5 scrollbar-hide shrink-0 min-h-[90px]">
        {codons.map((codon, index) => (
          <div 
            key={index}
            className={`
              flex flex-col items-center transition-all duration-300 min-w-[50px]
              ${index === currentStep ? 'scale-110 -translate-y-1' : 'opacity-60 scale-90'}
            `}
          >
            {index === currentStep && <div className="text-amber-600 font-bold animate-bounce text-[10px]">▼</div>}
            
            <div className={`
              px-2 py-1 rounded-md font-bold text-base shadow-sm border
              ${index === currentStep ? 'bg-amber-500 text-white border-amber-600' : 'bg-gray-200 text-gray-500 border-gray-300'}
            `}>
              {codon}
            </div>
            
            <div className="text-[15px] font-bold text-amber-800 mt-1 h-3 text-center w-full overflow-visible whitespace-nowrap">
              {index < addedIngredients.length ? addedIngredients[index] : ''}
            </div>
          </div>
        ))}
      </div>

      {/* --- 2. 코돈표 (Table) --- */}
      <div className={`w-full overflow-y-auto overflow-x-auto transition-transform duration-300 flex-1 border-t-2 border-amber-100 ${isError ? 'animate-shake' : ''} ${isFinished ? 'opacity-50 pointer-events-none' : ''}`}>
        <table className="w-full h-full border-collapse border border-gray-300 text-center text-sm bg-white">
          <thead className="sticky top-0 z-20 shadow-sm">
            <tr className="bg-green-100/80 backdrop-blur">
              <th rowSpan={2} className="border border-gray-300 p-1 min-w-[30px] w-[5%] bg-green-200"></th>
              <th rowSpan={2} className="border border-gray-300 p-1 min-w-[30px] w-[5%]"></th>
              <th colSpan={4} className="border border-gray-300 p-1 font-bold text-green-900 bg-blue-100">두 번째 알파벳</th>
              <th rowSpan={2} className="border border-gray-300 p-1 min-w-[30px] w-[5%]"></th>
              <th rowSpan={2} className="border border-gray-300 p-1 min-w-[30px] w-[5%] bg-green-200"></th>
            </tr>
            <tr className="bg-blue-50 font-bold text-blue-900">
              <th className="border border-gray-300 p-1 w-[20%] z-10 relative">U</th>
              <th className="border border-gray-300 p-1 w-[20%] z-10 relative">C</th>
              <th className="border border-gray-300 p-1 w-[20%] z-10 relative">A</th>
              <th className="border border-gray-300 p-1 w-[20%] z-10 relative">G</th>
            </tr>
          </thead>
          <tbody>
            
            {/* === U 행 === */}
            {['U', 'C', 'A', 'G'].map((thirdBase, idx) => (
              <tr key={`U-${idx}`} className="h-[60px]">
                
                {/* [수정 2] 왼쪽 첫 번째 알파벳 (Sticky 고정) */}
                {idx === 0 && 
                  <td rowSpan={16} className="border border-gray-300 bg-green-50 p-0 align-top">
                    <div className="sticky top-20 font-bold text-green-800 writing-vertical py-4 mx-auto select-none flex items-center justify-center h-40">
                      첫 번째 알파벳
                    </div>
                  </td>
                }
                
                {/* 왼쪽 블록 글자 (U, C, A, G) 고정 */}
                {idx === 0 && 
                  <td rowSpan={4} className="border border-gray-300 bg-yellow-50 p-0 align-top">
                     <div className="sticky top-20 font-bold text-lg flex items-center justify-center h-20">U</div>
                  </td>
                }
                
                {/* [수정 1] 모든 버튼 칸(td)에 h-[1px] p-0.5를 추가하여 버튼이 부모 높이를 상속받아 꽉 차게 만듦 */}
                {idx === 0 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("꿀", "ingredient", ["UUU", "UUC"])} className={btnClass(!isFinished)}>{renderBtnContent("꿀", ["UUU", "UUC"])}</button></td>}
                {idx === 0 && <td rowSpan={4} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("빵가루", "ingredient", ["UCU", "UCC", "UCA", "UCG"])} className={btnClass(!isFinished)}>{renderBtnContent("빵가루", ["UCU", "UCC", "UCA", "UCG"])}</button></td>}
                {idx === 0 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("별사탕", "ingredient", ["UAU", "UAC"])} className={btnClass(!isFinished)}>{renderBtnContent("별사탕", ["UAU", "UAC"])}</button></td>}
                {idx === 0 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("복숭아", "ingredient", ["UGU", "UGC"])} className={btnClass(!isFinished)}>{renderBtnContent("복숭아", ["UGU", "UGC"])}</button></td>}

                {idx === 2 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("젤리", "ingredient", ["UUA", "UUG"])} className={btnClass(!isFinished)}>{renderBtnContent("젤리", ["UUA", "UUG"])}</button></td>}
                {idx === 2 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("끝", "stop", ["UAA", "UAG"])} className={`${btnClass(!isFinished)} bg-red-100 border-red-400 text-red-900 font-black`}>{renderBtnContent("끝", ["UAA", "UAG"])}</button></td>}
                {idx === 2 && <td className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("끝", "stop", ["UGA"])} className={`${btnClass(!isFinished)} bg-red-100 border-red-400 text-red-900 font-black`}>{renderBtnContent("끝", ["UGA"])}</button></td>}
                {idx === 3 && <td className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("땅콩", "ingredient", ["UGG"])} className={btnClass(!isFinished)}>{renderBtnContent("땅콩", ["UGG"])}</button></td>}

                <td className="border border-gray-300 font-bold bg-gray-50 align-middle h-[1px]">{thirdBase}</td>
                
                {/* [수정 2] 오른쪽 세 번째 알파벳 (Sticky 고정) */}
                {idx === 0 && 
                  <td rowSpan={16} className="border border-gray-300 bg-green-50 p-0 align-top">
                    <div className="sticky top-20 font-bold text-green-800 writing-vertical py-4 mx-auto select-none flex items-center justify-center h-40">
                      세 번째 알파벳
                    </div>
                  </td>
                }
              </tr>
            ))}

            {/* === C 행 === */}
            {['U', 'C', 'A', 'G'].map((thirdBase, idx) => (
              <tr key={`C-${idx}`} className="h-[60px]">
                {idx === 0 && 
                  <td rowSpan={4} className="border border-gray-300 bg-yellow-50 p-0 align-top">
                     <div className="sticky top-20 font-bold text-lg flex items-center justify-center h-20">C</div>
                  </td>
                }
                
                {idx === 0 && <td rowSpan={4} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("젤리", "ingredient", ["CUU", "CUC", "CUA", "CUG"])} className={btnClass(!isFinished)}>{renderBtnContent("젤리", ["CUU", "CUC", "CUA", "CUG"])}</button></td>}
                {idx === 0 && <td rowSpan={4} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("버터", "ingredient", ["CCU", "CCC", "CCA", "CCG"])} className={btnClass(!isFinished)}>{renderBtnContent("버터", ["CCU", "CCC", "CCA", "CCG"])}</button></td>}
                {idx === 0 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("솜사탕", "ingredient", ["CAU", "CAC"])} className={btnClass(!isFinished)}>{renderBtnContent("솜사탕", ["CAU", "CAC"])}</button></td>}
                {idx === 0 && <td rowSpan={4} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("시나몬 가루", "ingredient", ["CGU", "CGC", "CGA", "CGG"])} className={btnClass(!isFinished)}>{renderBtnContent("시나몬 가루", ["CGU", "CGC", "CGA", "CGG"])}</button></td>}
                
                {idx === 2 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("호두", "ingredient", ["CAA", "CAG"])} className={btnClass(!isFinished)}>{renderBtnContent("호두", ["CAA", "CAG"])}</button></td>}
                
                <td className="border border-gray-300 font-bold bg-gray-50 align-middle h-[1px]">{thirdBase}</td>
              </tr>
            ))}

            {/* === A 행 === */}
            {['U', 'C', 'A', 'G'].map((thirdBase, idx) => (
              <tr key={`A-${idx}`} className="h-[60px]">
                {idx === 0 && 
                  <td rowSpan={4} className="border border-gray-300 bg-yellow-50 p-0 align-top">
                     <div className="sticky top-20 font-bold text-lg flex items-center justify-center h-20">A</div>
                  </td>
                }
                
                {idx === 0 && <td rowSpan={3} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("쑥", "ingredient", ["AUU", "AUC", "AUA"])} className={btnClass(!isFinished)}>{renderBtnContent("쑥", ["AUU", "AUC", "AUA"])}</button></td>}
                {idx === 0 && <td rowSpan={4} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("블루베리", "ingredient", ["ACU", "ACC", "ACA", "ACG"])} className={btnClass(!isFinished)}>{renderBtnContent("블루베리", ["ACU", "ACC", "ACA", "ACG"])}</button></td>}
                {idx === 0 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("딸기잼", "ingredient", ["AAU", "AAC"])} className={btnClass(!isFinished)}>{renderBtnContent("딸기잼", ["AAU", "AAC"])}</button></td>}
                {idx === 0 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("빵가루", "ingredient", ["AGU", "AGC"])} className={btnClass(!isFinished)}>{renderBtnContent("빵가루", ["AGU", "AGC"])}</button></td>}

                {idx === 2 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("무화과", "ingredient", ["AAA", "AAG"])} className={btnClass(!isFinished)}>{renderBtnContent("무화과", ["AAA", "AAG"])}</button></td>}
                {idx === 2 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("시나몬 가루", "ingredient", ["AGA", "AGG"])} className={btnClass(!isFinished)}>{renderBtnContent("시나몬 가루", ["AGA", "AGG"])}</button></td>}
                
                {idx === 3 && <td className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("시작", "start", ["AUG"])} className={`${btnClass(!isFinished)} bg-blue-100 !border-1 !border-blue-500`}>{renderBtnContent("시작", ["AUG"])}</button></td>}

                <td className="border border-gray-300 font-bold bg-gray-50 align-middle h-[1px]">{thirdBase}</td>
              </tr>
            ))}

            {/* === G 행 === */}
            {['U', 'C', 'A', 'G'].map((thirdBase, idx) => (
              <tr key={`G-${idx}`} className="h-[60px]">
                {idx === 0 && 
                  <td rowSpan={4} className="border border-gray-300 bg-yellow-50 p-0 align-top">
                     <div className="sticky top-20 font-bold text-lg flex items-center justify-center h-20">G</div>
                  </td>
                }
                
                {idx === 0 && <td rowSpan={4} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("크림치즈", "ingredient", ["GUU", "GUC", "GUA", "GUG"])} className={btnClass(!isFinished)}>{renderBtnContent("크림치즈", ["GUU", "GUC", "GUA", "GUG"])}</button></td>}
                {idx === 0 && <td rowSpan={4} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("솜사탕", "ingredient", ["GCU", "GCC", "GCA", "GCG"])} className={btnClass(!isFinished)}>{renderBtnContent("솜사탕", ["GCU", "GCC", "GCA", "GCG"])}</button></td>}
                {idx === 0 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("계란", "ingredient", ["GAU", "GAC"])} className={btnClass(!isFinished)}>{renderBtnContent("계란", ["GAU", "GAC"])}</button></td>}
                {idx === 0 && <td rowSpan={4} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("녹차 가루", "ingredient", ["GGU", "GGC", "GGA", "GGG"])} className={btnClass(!isFinished)}>{renderBtnContent("녹차 가루", ["GGU", "GGC", "GGA", "GGG"])}</button></td>}
                
                {idx === 2 && <td rowSpan={2} className="border border-gray-300 p-0.5 h-[1px]"><button onClick={() => handleIngredientClick("소금", "ingredient", ["GAA", "GAG"])} className={btnClass(!isFinished)}>{renderBtnContent("소금", ["GAA", "GAG"])}</button></td>}

                <td className="border border-gray-300 font-bold bg-gray-50 align-middle h-[1px]">{thirdBase}</td>
              </tr>
            ))}

          </tbody>
        </table>
      </div>

      {/* --- 3. 성공 화면 (완성) --- */}
      {isFinished && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 rounded-xl">
           <div className="w-[400px] animate-slide-up bg-green-50 border-4 border-green-600 p-6 rounded-2xl flex flex-col items-center text-center shadow-2xl relative">
              <div className="absolute inset-0 bg-yellow-100/30 animate-pulse rounded-xl pointer-events-none"></div>
              
              <h3 className="text-2xl font-black text-green-800 mb-2 flex items-center justify-center gap-2">
                <Check className="w-8 h-8" />
                쿠키 완성!
              </h3>
              
              <div className="w-32 h-32 mx-auto mb-4 bg-amber-200 rounded-full flex items-center justify-center shadow-inner border-4 border-amber-400">
                 <img 
                   src="/images/programs/gene-flow-rpg/cookie.png" 
                   alt="완성된 쿠키"
                   className="w-24 h-24 object-contain animate-spin-slow"
                 />
              </div>

              <p className="text-green-900 mb-6 font-bold text-lg">
                "맛있는 쿠키가 만들어졌어요!"
              </p>

              <button
                onClick={onComplete}
                className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-lg shadow-lg flex items-center gap-2 transition-transform hover:scale-105"
              >
                다음 화면으로 가기 <ArrowRight className="w-5 h-5" />
              </button>
           </div>
        </div>
      )}

      {isError && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white font-black bg-red-600 px-6 py-4 rounded-xl border-4 border-white shadow-2xl animate-bounce z-50 text-xl">
          ❌ 틀렸어요! 표를 잘 확인해보세요.
        </div>
      )}
      
      <style jsx>{`
        .writing-vertical {
            writing-mode: vertical-lr;
            text-orientation: upright;
            letter-spacing: 0.2em;
        }
      `}</style>
    </div>
  );
}
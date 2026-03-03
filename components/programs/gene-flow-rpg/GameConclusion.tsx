import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, RefreshCcw, HelpCircle, Check, Play } from 'lucide-react';

interface GameConclusionProps {
  onRestart: () => void;
}

// 드래그 가능한 단어 타입 (염기 A, U, T, G, C 포함)
type DragWord = '핵' | 'DNA' | 'RNA' | '전사' | '단백질' | '번역' | '리보솜' | '아미노산' | '코돈' | '3염기조합' | 'A' | 'U' | 'T' | 'G' | 'C';

export default function GameConclusion({ onRestart }: GameConclusionProps) {
  // 1~20 단계 관리
  const [step, setStep] = useState(1);
  
  // 드래그 앤 드롭 정답 상태
  const [filledSlots, setFilledSlots] = useState<{[key: string]: boolean}>({});
  
  // 현재 선택된 드래그 단어
  const [selectedWord, setSelectedWord] = useState<DragWord | null>(null);

  // 에러 메시지 상태
  const [isError, setIsError] = useState(false);

  // 힌트/추가정보 토글 상태
  const [showHintStep6, setShowHintStep6] = useState(false);
  const [showWhyStep16, setShowWhyStep16] = useState(false);

  // 단계 이동 함수
  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = (targetStep: number) => setStep(targetStep);

  // 드래그 앤 드롭 로직
  const handleWordClick = (word: DragWord) => {
    setSelectedWord(word);
    setIsError(false);
  };

  const handleSlotClick = (slotKey: string, correctWord: DragWord) => {
    if (selectedWord === correctWord) {
      setFilledSlots(prev => ({ ...prev, [slotKey]: true }));
      setSelectedWord(null);
    } else if (selectedWord) {
      // 에러 메시지 표시
      setIsError(true);
      setTimeout(() => setIsError(false), 3500);
      setSelectedWord(null);
    }
  };

  // 일반 슬롯 렌더링 함수
  const checkSlot = (key: string, label: string, targetStep: number) => {
    const isFilled = filledSlots[key];
    
    // 1. 정답 완료 or 최종 단계
    if (step === 19) return <span className="text-blue-600 font-extrabold text-base">{label}</span>;
    if (isFilled) return <span className="text-blue-600 font-extrabold text-base">{label}</span>;
    
    // 2. 현재 단계 (빈칸 버튼)
    if (step === targetStep) {
       return (
         <button 
           onClick={() => handleSlotClick(key, label as DragWord)}
           className={`px-2 py-0.5 rounded border-2 text-sm font-extrabold animate-pulse transition-colors whitespace-nowrap
             ${selectedWord 
                ? 'bg-indigo-50 border-indigo-500 text-indigo-600 cursor-pointer shadow-md' 
                : 'bg-white border-amber-400 text-gray-400' 
              }
           `}
         >
           빈칸
         </button>
       );
    }
    
    // 3. 비활성 단계
    return <span className="text-gray-300 font-bold">______</span>;
  };

  // [Step 6 전용] 염기 채우기 슬롯 렌더링
  const renderBaseSlot = (key: string, correctBase: DragWord) => {
      const isFilled = filledSlots[key];
      
      if (isFilled) {
          return <div className="w-10 h-10 border-2 border-red-400 bg-red-100 flex items-center justify-center font-bold text-red-600 rounded-lg shadow-sm">{correctBase}</div>;
      }

      return (
        <button 
          onClick={() => handleSlotClick(key, correctBase)}
          className={`w-10 h-10 border-2 rounded-lg flex items-center justify-center font-bold text-sm transition-all shadow-sm
            ${selectedWord 
               ? 'bg-indigo-50 border-indigo-500 text-indigo-600 animate-pulse cursor-pointer' 
               : 'bg-white border-gray-300 text-gray-400'
             }
          `}
        >
          ?
        </button>
      );
  };

  // --------------------------------------------------------------------------------
  // [상단 패널] 다이어그램 렌더링
  // --------------------------------------------------------------------------------
  const renderDiagram = () => {
    // 배경 요소들이 흐려져야 하는 단계
    const isDimmed = [6, 13, 16, 17, 18].includes(step);

    return (
      <div className="relative w-full h-full bg-white rounded-xl shadow-inner border-4 border-amber-100 overflow-hidden">
        
        {/* ============================================================
            [배경 레이어] - isDimmed일 때 클릭 불가 및 흐림 처리
           ============================================================ */}
        <div className={`absolute inset-0 w-full h-full transition-opacity duration-500 ${isDimmed ? 'opacity-20 pointer-events-none' : 'opacity-100'}`}>
            
            {/* 전체 배경 */}
            <div className="absolute inset-0 z-0">
                <img src="/images/programs/gene-flow-rpg/bakery.png" className="w-full h-full object-cover opacity-30" />
            </div>

            {/* 1. 핵 (Nucleus) - 왼쪽 */}
            <div className="absolute top-4 left-4 w-[280px] h-[280px] rounded-full border-4 border-amber-800/20 z-10 overflow-hidden shadow-md bg-white/40 backdrop-blur-sm">
                <div className="absolute inset-0 z-0"><img src="/images/programs/gene-flow-rpg/container.png" className="w-full h-full object-cover opacity-50" /></div>
                
                <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 bg-white/80 px-3 py-1 rounded shadow-sm text-center min-w-[160px]">
                    <span className="text-sm text-gray-700 block font-bold">레시피 책 보관 창고</span>
                    <span className="font-extrabold text-amber-900 text-base">= ( {checkSlot('nucleus', '핵', 5)} )</span>
                </div>

                <div className="absolute top-[80px] left-[70px] z-20 flex items-center gap-2">
                    <img src="/images/programs/gene-flow-rpg/book.png" className="w-12 h-12 object-contain" />
                    <div className="text-sm text-left leading-tight">
                        <div className="text-gray-700 font-bold">사장님의<br/>레시피 책</div>
                        <div className="font-extrabold text-amber-900">= ( {checkSlot('dna', 'DNA', 5)} )</div>
                    </div>
                </div>
                
                <div className="absolute top-[135px] left-[60px] z-20 flex items-center gap-2">
                    <div className="text-sm font-extrabold text-gray-600">( {checkSlot('transcription', '전사', 5)} )</div>
                    <svg width="20" height="60" viewBox="0 0 24 60" className="drop-shadow-sm">
                        <line x1="12" y1="0" x2="12" y2="50" stroke="#d97706" strokeWidth="4" />
                        <path d="M4 48 L12 58 L20 48" fill="none" stroke="#d97706" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </div>

                <div className="absolute top-[200px] left-[70px] z-20 flex items-center gap-2">
                    <img src="/images/programs/gene-flow-rpg/paper.png" className="w-10 h-10 object-contain" />
                    <div className="text-sm text-left leading-tight">
                        <div className="text-gray-700 font-bold">도둑이 옮겨<br/>적은 쪽지</div>
                        <div className="font-extrabold text-amber-900">= ( {checkSlot('rna', 'RNA', 5)} )</div>
                    </div>
                </div>
            </div>

            {/* 2. 연결부 (도둑) */}
            <div className="absolute top-[250px] left-[250px] w-25 z-0 flex items-center">
                <div className="h-1.5 bg-amber-400 w-full relative shadow-sm rounded-full">
                    <div className="absolute right-0 -top-1 w-4 h-4 border-t-4 border-r-4 border-amber-400 rotate-45"></div>
                </div>
                <img src="/images/programs/gene-flow-rpg/thief.png" className="w-12 h-12 absolute -top-10 left-7 animate-bounce-slow" />
            </div>

            {/* 3. 세포질 (Cytoplasm) - 오른쪽 */}
            <div className="absolute top-4 right-4 w-[250px] h-[380px] z-10">
                <div className="absolute top-4 left-2 right-2 z-20 bg-white/90 p-3 rounded-xl shadow-md border-2 border-amber-200 text-center space-y-3">
                    <div>
                        <span className="text-gray-700 block text-sm font-bold">* 쿠키가 만들어지는 곳</span>
                        <span className="font-extrabold text-amber-900 text-base">= ( {checkSlot('ribosome', '리보솜', 12)} )</span>
                    </div>
                    <div>
                        <span className="text-gray-700 block text-sm font-bold">* 쿠키를 만드는 재료</span>
                        <span className="font-extrabold text-amber-900 text-base">= ( {checkSlot('amino', '아미노산', 15)} )</span>
                    </div>
                </div>

                <div className="absolute top-[200px] left-1/2 -translate-x-1/2 z-20">
                    <img src="/images/programs/gene-flow-rpg/paper.png" className="w-12 h-12 object-contain drop-shadow-md" />
                </div>

                <div className="absolute top-[260px] left-[48px] z-20 flex items-center gap-3">
                    <div className="text-sm font-extrabold text-gray-600">( {checkSlot('translation', '번역', 12)} )</div>
                    <svg width="20" height="50" viewBox="0 0 24 50" className="drop-shadow-sm">
                        <line x1="12" y1="0" x2="12" y2="40" stroke="#d97706" strokeWidth="4" />
                        <path d="M4 38 L12 48 L20 38" fill="none" stroke="#d97706" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </div>

                <div className="absolute top-[320px] left-1/3 -translate-x-1/2 z-20 flex items-center gap-2 w-full justify-center">
                    <div className="text-sm text-right leading-tight">
                        <div className="text-gray-700 font-bold">쿠키</div>
                        <div className="font-extrabold text-amber-900">= ( {checkSlot('protein', '단백질', 12)} )</div>
                    </div>
                    <img src="/images/programs/gene-flow-rpg/cookie.png" className="w-14 h-14 object-contain drop-shadow-md" />
                </div>
            </div>
        </div>

        {/* ============================================================
            [오버레이 레이어] - isDimmed 바깥에 배치하여 항상 클릭 가능
           ============================================================ */}
        
        {/* Step 6 오버레이 (3단 구조) */}
        {step === 6 && (
            <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl animate-fade-in">
                <div className="bg-white p-6 rounded-xl shadow-2xl max-w-lg w-full flex flex-col gap-4">
                    
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="font-bold text-xl text-amber-900">🧬 RNA 빈칸 채우기</h3>
                        <button onClick={() => setShowHintStep6(!showHintStep6)} className="text-xs bg-yellow-100 text-yellow-800 px-3 py-1.5 rounded-full hover:bg-yellow-200 font-bold shadow-sm transition-colors">
                            {showHintStep6 ? '힌트 닫기' : '힌트 보기'}
                        </button>
                    </div>

                    {showHintStep6 && (
                        <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-sm text-amber-900 mb-2 shadow-inner">
                            <p className="font-bold text-gray-700 mb-1">[힌트]</p>
                            <p><strong>사장님의 레시피 책</strong> = DNA 반대 가닥 (TACTGC...)</p>
                            <p><strong>도둑의 쪽지</strong> = RNA (AUGACG...)</p>
                        </div>
                    )}

                    <div className="flex flex-col items-center gap-2">
                        {/* 1. DNA */}
                        <div className="flex items-center gap-3 w-full justify-center">
                            <span className="font-bold text-gray-500 w-32 text-right">DNA</span>
                            <div className="flex gap-2">
                                {['A','T','G','C'].map(b => (
                                    <div key={b} className="w-10 h-10 border-2 border-gray-200 bg-gray-50 flex items-center justify-center font-bold text-gray-400 rounded-lg shadow-sm">
                                        {b}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 2. DNA 반대 가닥 */}
                        <div className="flex items-center gap-3 w-full justify-center">
                            <span className="font-bold text-gray-800 w-32 text-right">DNA 반대 가닥</span>
                            <div className="flex gap-2">
                                {['T','A','C','G'].map(b => (
                                    <div key={b} className="w-10 h-10 border-2 border-gray-300 bg-white flex items-center justify-center font-bold text-gray-700 rounded-lg shadow-sm">
                                        {b}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 화살표 */}
                        <div className="flex w-full justify-center pl-32">
                            <div className="text-amber-500 text-2xl animate-bounce">⬇️</div>
                        </div>

                        {/* 3. RNA (빈칸) - 정답: A U G C */}
                        <div className="flex items-center gap-3 w-full justify-center">
                            <span className="font-bold text-red-600 w-32 text-right">RNA</span>
                            <div className="flex gap-2">
                                {/* [수정완료] DNA 반대 가닥(T A C G)의 짝꿍은 A U G C */}
                                {renderBaseSlot('rna_1', 'A')} {/* T의 짝 = A */}
                                {renderBaseSlot('rna_2', 'U')} {/* A의 짝 = U */}
                                {renderBaseSlot('rna_3', 'G')} {/* C의 짝 = G */}
                                {renderBaseSlot('rna_4', 'C')} {/* G의 짝 = C */}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* Step 13, 16, 17, 18 오버레이 (기존 유지) */}
        {step === 13 && (
             <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl animate-fade-in">
                <div className="bg-white p-6 rounded-xl shadow-2xl flex items-center gap-8">
                    <div className="text-center"><div className="flex items-center gap-1 mb-2"><div className="w-10 h-10 rounded-full bg-red-400 shadow-inner flex items-center justify-center text-white text-xs font-bold">아미노산</div><div className="h-1 w-6 bg-gray-400"></div><div className="w-10 h-10 rounded-full bg-yellow-400 shadow-inner flex items-center justify-center text-white text-xs font-bold">아미노산</div><div className="h-1 w-6 bg-gray-400"></div><div className="w-10 h-10 rounded-full bg-blue-400 shadow-inner flex items-center justify-center text-white text-xs font-bold">아미노산</div></div><div className="text-xs font-bold text-gray-500">펩타이드 결합</div></div>
                    <ArrowRight className="text-gray-400" />
                    <div className="text-center relative"><img src="/images/programs/gene-flow-rpg/cookie.png" className="w-20 h-20 object-contain drop-shadow-lg" /><div className="font-bold text-amber-900 mt-2">단백질(쿠키)</div></div>
                </div>
             </div>
        )}
        {step === 16 && (
             <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl animate-fade-in">
                <div className="bg-white p-4 rounded-xl shadow-2xl max-w-lg w-full max-h-[90%] overflow-y-auto">
                    <h3 className="font-bold text-center mb-4">암호 해석표 (코돈표)</h3>
                    <div className="grid grid-cols-2 gap-4"><div className="border rounded p-2 text-center bg-amber-50"><div className="text-xs font-bold mb-1">게임용 (재료)</div><div className="text-[10px] space-y-1"><div>UUU: 꿀</div><div>AUG: 시작</div><div>...</div></div></div><div className="border rounded p-2 text-center bg-blue-50"><div className="text-xs font-bold mb-1">실제 (아미노산)</div><div className="text-[10px] space-y-1"><div>UUU: 페닐알라닌</div><div>AUG: 메싸이오닌</div><div>...</div></div></div></div>
                </div>
             </div>
        )}
        {(step === 17 || step === 18) && (
             <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl animate-fade-in">
                 <div className="bg-white p-6 rounded-xl shadow-2xl w-full max-w-md space-y-6">
                     <div className="flex items-center gap-4"><span className="font-bold w-16 text-right text-gray-600 text-sm">DNA<br/>(3염기조합)</span><div className="flex gap-2">{['T','A','C'].map(b => <div key={b} className="w-8 h-10 bg-gray-200 flex items-center justify-center font-bold text-gray-700 rounded border border-gray-300">{b}</div>)}</div>{step === 18 ? (<div className="ml-auto">{checkSlot('triplet', '3염기조합', 18)}</div>) : null}</div>
                     <div className="flex justify-center -my-2"><ArrowRight className="rotate-90 text-gray-400"/></div>
                     <div className="flex items-center gap-4"><span className="font-bold w-16 text-right text-red-600 text-sm">RNA<br/>(코돈)</span><div className="flex gap-2">{['A','U','G'].map(b => <div key={b} className="w-8 h-10 bg-red-100 flex items-center justify-center font-bold text-red-600 rounded border border-red-300">{b}</div>)}</div>{step === 18 ? (<div className="ml-auto">{checkSlot('codon', '코돈', 18)}</div>) : null}</div>
                 </div>
             </div>
        )}

      </div>
    );
  };

  // --------------------------------------------------------------------------------
  // [하단 패널] 단계별 텍스트
  // --------------------------------------------------------------------------------
  const renderRightPanel = () => {
    if (step === 20) return null;

    return (
      <div className="w-full h-full flex flex-col justify-center relative py-4">
        <div className="bg-white p-6 rounded-xl shadow-lg border-2 border-amber-500 relative min-h-[200px] flex flex-col justify-center">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-white border-t-2 border-l-2 border-amber-500 rotate-45"></div>

            {step === 1 && (
                <div className="space-y-4">
                    <p className="font-bold text-lg text-amber-800">이제 오늘 일어났던 일을 세포와 비교하여 정리해볼까요?</p>
                    <p className="leading-relaxed">사장님은 창고 안에 <span className="text-blue-600 font-bold">레시피</span>들을 보관해두셨다 했죠.<br/>그리고 도둑이 이 창고에서 레시피 일부분을 적어서 도망갔어요.</p>
                    <p className="leading-relaxed">도둑은 밖에서 <span className="text-blue-600 font-bold">쪽지</span>를 보고 사장님의 <span className="text-blue-600 font-bold">쿠키</span>를 만들어 팔았다 했죠.</p>
                </div>
            )}
            {step === 2 && <div className="space-y-4 text-center"><p className="text-xl font-bold text-amber-900">이와 비슷한 과정이<br/>우리 세포 안에서도 일어나는데,<br/>한번 비교해서 살펴볼까요?</p></div>}
            {step === 3 && <div className="space-y-4"><p className="leading-relaxed">쿠키 나라에서 레시피 책을 보관하고 있는 <strong>창고</strong>는 세포의 <span className="text-red-600 font-bold">핵</span>이에요.</p><p className="leading-relaxed">사장님의 레시피 책은 <span className="text-red-600 font-bold">DNA</span>에 해당하고,<br/>도둑이 옮겨적은 쪽지는 <span className="text-red-600 font-bold">RNA</span>라 할 수 있어요.</p></div>}
            {step === 4 && <div className="space-y-4"><p className="leading-relaxed">오늘 우리가 잡은 도둑은 <strong>창고(핵)</strong> 안에 들어가서<br/><strong>책(DNA)</strong>의 일부분을 <strong>쪽지(RNA)</strong>에 옮겨적었죠?</p><p className="leading-relaxed">세포에서 해당되는 이 과정은 <span className="text-red-600 font-bold text-xl">전사</span>라고 해요.</p><div className="bg-amber-50 p-2 rounded text-sm text-amber-900">* <strong>전사</strong>: 핵 속에서, 수많은 DNA 염기서열 중 일부를 RNA로 옮기는 과정<br/>(DNA 유전 정보 &rarr; RNA)</div></div>}
            {step === 5 && (
                <div className="space-y-4 text-center">
                    <p className="font-bold text-lg text-indigo-700">설명한 내용을 위쪽 화면의<br/>빛나는 빈칸에 채워볼까요?</p>
                    <p className="text-sm text-gray-500">(아래 단어를 클릭하고, 위쪽 빈칸을 클릭하세요)</p>
                    <div className="flex flex-wrap gap-2 justify-center mt-4">
                        {['핵', 'DNA', 'RNA', '전사'].map((word) => (
                            <button key={word} onClick={() => handleWordClick(word as DragWord)} className={`px-4 py-2 rounded-lg font-bold shadow-md transition-all ${selectedWord === word ? 'bg-indigo-600 text-white scale-110' : 'bg-white border-2 border-indigo-200 hover:bg-indigo-50'}`}>{word}</button>
                        ))}
                    </div>
                    {filledSlots['nucleus'] && filledSlots['dna'] && filledSlots['rna'] && filledSlots['transcription'] && (
                        <div className="mt-2 text-green-600 font-bold flex items-center justify-center gap-1"><Check className="w-5 h-5"/> 정답입니다! 다음으로 넘어가세요.</div>
                    )}
                </div>
            )}
            
            {/* Step 6, 7, 8 */}
            {(step === 6 || step === 7 || step === 8) && (
                 <div className="space-y-4">
                    {(step === 6) && (
                        <div className="space-y-4 text-center">
                            <p className="font-bold text-green-700">잘했어요!</p>
                            <p className="leading-relaxed">
                                그럼 이제 사장님의 레시피 책은 DNA, 도둑의 쪽지는 RNA라는 것에 주목해서 빈칸을 채워보세요.
                            </p>
                            <p className="text-sm text-gray-500 mt-2">(아래 염기를 클릭하고, 위의 빈칸을 클릭하세요)</p>
                            
                            {/* [수정] 염기 선택 버튼 (T 포함 5개) */}
                            <div className="flex flex-wrap gap-2 justify-center mt-4">
                                {['U', 'A', 'T', 'G', 'C'].map((word) => (
                                    <button key={word} onClick={() => handleWordClick(word as DragWord)} className={`w-12 h-12 rounded-lg font-bold shadow-md transition-all text-xl ${selectedWord === word ? 'bg-indigo-600 text-white scale-110' : 'bg-white border-2 border-indigo-200 hover:bg-indigo-50 text-indigo-900'}`}>{word}</button>
                                ))}
                            </div>

                            {/* 정답 확인 메시지 (4개 슬롯 체크) */}
                            {filledSlots['rna_1'] && filledSlots['rna_2'] && filledSlots['rna_3'] && filledSlots['rna_4'] && (
                                <div className="mt-4 text-green-600 font-bold flex items-center justify-center gap-1"><Check className="w-5 h-5"/> 모두 맞췄어요! 다음으로 넘어가세요.</div>
                            )}
                        </div>
                    )}
                    {step === 7 && <p className="leading-relaxed">잘 해결했어요.<br/>DNA는 두 가닥으로 염기 A, T, G, C로 구성되고,<br/>RNA는 한 가닥으로 염기 A, U, G, C로 구성돼요.</p>}
                    {step === 8 && <p className="leading-relaxed">DNA의 티아민(T)과 RNA의 유라실(U)은<br/>비슷한 특징을 가져서 똑같이 아데닌(A)에 대응되는 거에요.<br/><br/>DNA에서의 염기 결합과 같이 전사 과정에도 대응되는 염기가 연결된답니다.</p>}
                 </div>
            )}

            {step === 9 && <div className="space-y-4"><p>다음 과정을 살펴볼게요.<br/>도둑이 쪽지를 들고 창고 밖으로 나가서 쿠키를 만들기 시작했어요.</p></div>}
            {step === 10 && <div className="space-y-4"><p>이렇게 쪽지로 쿠키를 만드는 과정을 <span className="text-red-600 font-bold">번역</span>이라고 해요.<br/>여기서 <strong>쿠키는 단백질</strong>이에요.<br/><br/>그렇다면 <span className="text-red-600 font-bold">번역</span>은 <span className="text-red-600 font-bold">RNA</span>가 <span className="text-red-600 font-bold">단백질</span>로 합성되는 과정이라 할 수 있겠네요.</p></div>}
            {step === 11 && <div className="space-y-4"><p>도둑이 창고 밖에서 쿠키를 만든 것처럼,<br/>우리 세포 안에서도 RNA가 핵 밖으로 나가서<br/><strong>세포질</strong>에 있는 <strong>라이보솜</strong>에서 단백질 합성이 일어나요.</p></div>}
            
            {step === 12 && (
                <div className="space-y-4 text-center">
                    <p className="font-bold text-lg text-indigo-700">설명한 내용을 위쪽 화면의<br/>빛나는 빈칸에 채워볼까요?</p>
                    <div className="flex flex-wrap gap-2 justify-center mt-4">
                        {['단백질', '번역', '리보솜'].map((word) => (
                            <button key={word} onClick={() => handleWordClick(word as DragWord)} className={`px-4 py-2 rounded-lg font-bold shadow-md transition-all ${selectedWord === word ? 'bg-indigo-600 text-white scale-110' : 'bg-white border-2 border-indigo-200 hover:bg-indigo-50'}`}>{word}</button>
                        ))}
                    </div>
                     {filledSlots['protein'] && filledSlots['translation'] && filledSlots['ribosome'] && (
                        <div className="mt-2 text-green-600 font-bold flex items-center justify-center gap-1"><Check className="w-5 h-5"/> 정답입니다!</div>
                    )}
                </div>
            )}
            
            {(step === 13 || step === 14) && <div className="space-y-4">{step === 13 && <p>아미노산은 <strong>펩타이드 결합</strong>으로 연결되어 단백질을 만들어요.<br/>즉, 쿠키 재료 = <strong>아미노산</strong> 이겠죠?</p>}
            {step === 14 && <p>쪽지를 보고 쿠키 재료를 순서대로 알 수 있었던 것과 같이<br/>RNA에는 아미노산의 정보가 순서대로 적혀있어요.<br/><br/>그래서 RNA의 유전정보가 단백질로 전달되는 번역이 일어날 수 있는 거죠.</p>}</div>}
            
            {step === 15 && (
                <div className="space-y-4 text-center">
                    <p className="font-bold text-lg text-indigo-700">마지막 빈칸(재료)을 채워볼까요?</p>
                     <div className="flex flex-wrap gap-2 justify-center mt-4">
                        {['아미노산'].map((word) => (
                            <button key={word} onClick={() => handleWordClick(word as DragWord)} className={`px-4 py-2 rounded-lg font-bold shadow-md transition-all ${selectedWord === word ? 'bg-indigo-600 text-white scale-110' : 'bg-white border-2 border-indigo-200 hover:bg-indigo-50'}`}>{word}</button>
                        ))}
                    </div>
                     {filledSlots['amino'] && (
                        <div className="mt-2 text-green-600 font-bold flex items-center justify-center gap-1"><Check className="w-5 h-5"/> 완벽해요!</div>
                    )}
                </div>
            )}
            
            {step === 16 && (
                <div className="space-y-4">
                    <p>우리가 표에서 재료를 찾을 때 알파벳 3개씩 묶어서 찾았죠?<br/>이 표는 사실 <strong>RNA의 염기 조합(코돈표)</strong>예요.</p>
                    <button onClick={() => setShowWhyStep16(true)} className="flex items-center gap-2 bg-yellow-100 px-3 py-2 rounded-lg text-amber-800 font-bold hover:bg-yellow-200 w-full justify-center">
                        <HelpCircle className="w-5 h-5"/> 왜 3글자씩 묶었을까요?
                    </button>
                    {showWhyStep16 && (
                        <div className="bg-white border border-gray-200 p-3 rounded text-sm text-gray-600 shadow-sm mt-2">우리 몸의 아미노산은 20종류인데, 염기는 4종류뿐이라서 그래요.<br/>- 1개씩: 4가지 (부족)<br/>- 2개씩: 16가지 (부족)<br/>- 3개씩: 64가지 (충분!)</div>
                    )}
                </div>
            )}
            {step === 17 && <div className="space-y-4"><p>아미노산 하나를 의미하는 RNA의 염기 세 쌍을 <span className="text-red-600 font-bold">코돈</span>이라고 해요.</p><p>그리고 이에 대응하는 DNA의 염기 세 쌍은 <span className="text-red-600 font-bold">3염기조합</span>이라고 부른답니다.</p></div>}
            
            {step === 18 && (
                <div className="space-y-4 text-center">
                    <p className="font-bold text-indigo-700">마지막으로 코돈과 3염기조합을<br/>올바른 위치에 넣어보세요.</p>
                     <div className="flex flex-wrap gap-2 justify-center mt-4">
                        {['코돈', '3염기조합'].map((word) => (
                            <button key={word} onClick={() => handleWordClick(word as DragWord)} className={`px-4 py-2 rounded-lg font-bold shadow-md transition-all ${selectedWord === word ? 'bg-indigo-600 text-white scale-110' : 'bg-white border-2 border-indigo-200 hover:bg-indigo-50'}`}>{word}</button>
                        ))}
                    </div>
                </div>
            )}
            
            {step === 19 && (
                <div className="space-y-4 text-center">
                    <p className="text-2xl font-black text-green-700 mb-4">오늘의 학습이 모두 끝났어요!</p>
                    <p className="text-lg text-gray-700">쿠키 나라를 기억하며<br/>전사, 번역 과정을 마스터했길 바라요. 🎉</p>
                </div>
            )}

        </div>

        {/* 하단 네비게이션 버튼 */}
        <div className="mt-6 flex justify-between items-center h-16">
            {[5, 12, 15, 18].includes(step) && (
                <button onClick={() => prevStep(step === 5 ? 3 : step === 12 ? 9 : step === 15 ? 13 : 16)} className="flex items-center text-gray-500 hover:text-amber-600 font-bold bg-white px-4 py-2 rounded-lg shadow border">
                    <ArrowLeft className="w-5 h-5 mr-1"/> 다시 설명 보기
                </button>
            )}
            <div className="ml-auto">
                 { !((step === 5 && (!filledSlots['nucleus'] || !filledSlots['dna'] || !filledSlots['rna'] || !filledSlots['transcription'])) ||
                    (step === 6 && (!filledSlots['rna_1'] || !filledSlots['rna_2'] || !filledSlots['rna_3'] || !filledSlots['rna_4'])) ||
                    (step === 12 && (!filledSlots['protein'] || !filledSlots['translation'] || !filledSlots['ribosome'])) ||
                    (step === 15 && (!filledSlots['amino'])) ||
                    (step === 18 && (!filledSlots['codon'] || !filledSlots['triplet']))
                    ) && (
                    <button onClick={nextStep} className="px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-lg flex items-center gap-2 transition-all hover:scale-105">
                        {step === 19 ? '학습 정리 보러가기' : '다음'} <ArrowRight className="w-5 h-5" />
                    </button>
                 )}
            </div>
        </div>
      </div>
    );
  };

  // --------------------------------------------------------------------------------
  // [메인 렌더링] (세로 레이아웃 고정)
  // --------------------------------------------------------------------------------
  
  if (step === 20) {
      return (
         <div className="flex flex-col items-center w-full max-w-3xl h-full justify-center animate-fade-in">
            <div className="flex items-end gap-4 mb-8">
                <img src="/images/programs/gene-flow-rpg/chef.png" className="w-32 h-32 object-contain" />
                <img src="/images/programs/gene-flow-rpg/cookie.png" className="w-24 h-24 object-contain animate-bounce" />
                <img src="/images/programs/gene-flow-rpg/catched.png" className="w-32 h-32 object-contain opacity-80" />
            </div>
            <div className="bg-white p-8 rounded-xl shadow-lg border-4 border-amber-500 w-full text-center relative">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-amber-600 text-white px-6 py-2 rounded-full font-bold shadow-md">오늘 배운 내용 정리</div>
                <div className="text-left space-y-6 mt-4">
                  <div className="bg-amber-50 p-6 rounded-xl border border-amber-200">
                      <ul className="list-disc pl-5 space-y-3 text-lg text-amber-900">
                          <li><strong className="text-indigo-700">DNA (레시피)</strong>는 <strong className="text-indigo-700">핵 (창고)</strong> 속에 안전하게 보관됩니다.</li>
                          <li><strong className="text-red-600">RNA (쪽지)</strong>로 정보를 복사하는 것을 <strong className="text-red-600 border-b-2 border-red-300">전사</strong>라고 합니다.</li>
                          <li><strong className="text-green-700">리보솜 (주방)</strong>에서 RNA 정보를 읽어 <strong className="text-green-700">단백질 (쿠키)</strong>을 만드는 것을 <strong className="text-green-700 border-b-2 border-green-300">번역</strong>이라고 합니다.</li>
                      </ul>
                  </div>
                </div>
                <div className="flex justify-center mt-8">
                     <div className="bg-white p-2 border rounded shadow-sm opacity-70 scale-75 origin-top">
                         <div className="text-xs font-bold text-center mb-1 text-gray-500">완성된 개념도</div>
                         <div className="w-[200px] h-[150px] bg-gray-100 rounded relative overflow-hidden">
                            <div className="absolute top-2 left-2 w-20 h-20 rounded-full border border-gray-300 bg-amber-50"></div>
                            <div className="absolute bottom-2 right-2 w-20 h-24 rounded border border-gray-300 bg-blue-50"></div>
                         </div>
                     </div>
                </div>
                <button onClick={onRestart} className="w-full mt-4 py-4 bg-gray-800 hover:bg-gray-900 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-colors shadow-lg"><RefreshCcw className="w-5 h-5" />처음으로 돌아가기</button>
            </div>
         </div>
      );
  }

  return (
    <div className="w-full h-full flex flex-col items-center p-4 gap-4 animate-fade-in bg-[#FFF8E7] overflow-y-auto relative">
        
        {/* 에러 메시지 UI 추가 (화면 중앙) */}
        {isError && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white font-black bg-red-600 px-6 py-4 rounded-xl border-4 border-white shadow-2xl animate-bounce z-50 text-xl whitespace-nowrap">
              ❌ 거기가 아닌 것 같아요! 다시 생각해보세요.
            </div>
        )}

        {/* 상단 패널: 다이어그램 */}
        <div className="relative w-full max-w-[600px] h-[420px] shrink-0">
            {renderDiagram()}
        </div>

        {/* 하단 패널: 텍스트 (너비 제한) */}
        <div className="w-full max-w-[600px] flex-1">
            {renderRightPanel()}
        </div>
    </div>
  );
}
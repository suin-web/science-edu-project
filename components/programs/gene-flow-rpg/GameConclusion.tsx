import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, RefreshCcw, HelpCircle, Check } from 'lucide-react';

interface GameConclusionProps {
  onRestart: () => void;
}

// 드래그 가능한 단어 타입
type DragWord = '핵' | 'DNA' | 'RNA' | '전사' | '단백질' | '번역' | '라이보솜' | '아미노산' | '코돈' | '3염기조합' | 'A' | 'U' | 'T' | 'G' | 'C';

export default function GameConclusion({ onRestart }: GameConclusionProps) {
  // 1~20 단계 관리
  const [step, setStep] = useState(1);
  
  // 드래그 앤 드롭 정답 상태
  const [filledSlots, setFilledSlots] = useState<{[key: string]: boolean}>({});
  
  // 현재 선택된 단어
  const [selectedWord, setSelectedWord] = useState<DragWord | null>(null);

  // 에러 메시지 상태
  const [isError, setIsError] = useState(false);

  // 힌트/추가정보 토글 상태
  const [showHintStep6, setShowHintStep6] = useState(false);
  const [showWhyStep16, setShowWhyStep16] = useState(false);

  // =========================================================================
  // [추가 포인트 1] 배열을 무작위로 섞는 셔플 함수
  const shuffleArray = (array: any[]) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // [추가 포인트 2] 단계별 단어 목록을 랜덤으로 섞어 고정 (단계가 바뀔 때만 재계산)
  const step5Words = React.useMemo(() => shuffleArray(['핵', 'DNA', 'RNA', '전사']), [step]);
  const step6Words = React.useMemo(() => shuffleArray(['U', 'A', 'T', 'G', 'C']), [step]);
  const step13Words = React.useMemo(() => shuffleArray(['단백질', '번역', '라이보솜', '아미노산']), [step]);
  const step18Words = React.useMemo(() => shuffleArray(['코돈', '3염기조합']), [step]);
  // =========================================================================

  // 단계 이동 함수
  const nextStep = () => setStep(prev => prev === 13 ? 16 : prev + 1);
  const prevStep = (targetStep: number) => setStep(targetStep);

  // 단어 클릭 로직
  const handleWordClick = (word: DragWord) => {
    setSelectedWord(word);
    setIsError(false);
  };

  // 슬롯 클릭 (정답 확인) 로직
  const handleSlotClick = (slotKey: string, correctWord: DragWord) => {
    if (selectedWord === correctWord) {
      setFilledSlots(prev => ({ ...prev, [slotKey]: true }));
      setSelectedWord(null);
    } else if (selectedWord) {
      setIsError(true);
      setTimeout(() => setIsError(false), 2000);
      setSelectedWord(null);
    }
  };

  // 일반 슬롯 렌더링 함수
  const checkSlot = (key: string, label: string, targetStep: number) => {
    const isFilled = filledSlots[key];
    
    if (step === 19 || isFilled) return <span className="text-blue-600 font-extrabold text-base">{label}</span>;
    
    if (step === targetStep) {
       return (
         <button 
           onClick={() => handleSlotClick(key, label as DragWord)}
           className={`px-2 py-0.5 rounded border-2 text-sm font-extrabold animate-pulse transition-colors whitespace-nowrap shadow-sm
             ${selectedWord ? 'bg-indigo-50 border-indigo-500 text-indigo-600 cursor-pointer' : 'bg-white border-amber-400 text-gray-400'}`}
         >
           빈칸
         </button>
       );
    }
    return <span className="text-gray-300 font-bold">______</span>;
  };

  // [Step 6 전용] 염기 채우기 슬롯 렌더링
  const renderBaseSlot = (key: string, correctBase: DragWord) => {
      // 1. 빈칸이 채워졌을 때 (정답 상태)의 크기 조절
      if (filledSlots[key]) {
          return <div className="w-14 h-14 border-2 border-red-400 bg-red-100 flex items-center justify-center font-bold text-red-600 rounded-lg shadow-sm text-2xl">{correctBase}</div>;
      }
      
      // 2. 빈칸이 비어있을 때 (클릭 전)의 크기 조절
      return (
        <button 
          onClick={() => handleSlotClick(key, correctBase)}
          className={`w-14 h-14 border-2 rounded-lg flex items-center justify-center font-bold text-2xl transition-all shadow-sm
            ${selectedWord ? 'bg-indigo-50 border-indigo-500 text-indigo-600 animate-pulse cursor-pointer' : 'bg-white border-gray-300 text-gray-400'}`}
        >
          ?
        </button>
      );
  };

  // --------------------------------------------------------------------------------
  // [상단 패널] 단계별 텍스트 및 문제 영역 (말풍선 형태)
  // --------------------------------------------------------------------------------
  const renderTextPanel = () => {
    if (step === 20) return null;

    return (
      <div className="w-full flex flex-col justify-center relative">
        {/* 말풍선 컨테이너 */}
        <div className="bg-white p-8 rounded-3xl shadow-xl border-2 border-amber-400 relative min-h-[190px] flex flex-col justify-center">
            
            {/* 말풍선 꼬리 (아래쪽을 향함) */}
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-white border-b-2 border-r-2 border-amber-400 rotate-45"></div>

            {step === 1 && (
                <div className="space-y-4 text-center">
                    <p className="font-black text-2xl text-amber-900 mb-4">오늘 일어난 일을 세포와 비교해볼까요?</p>
                    <p className="leading-relaxed text-lg text-amber-950">사장님은 창고 안에 <span className="text-blue-600 font-black">레시피 책</span>들을 보관해두셨다 했죠.<br/>그리고 도둑이 이 창고에서 레시피 일부분을 적어서 도망갔어요.</p>
                    <p className="leading-relaxed text-lg text-amber-950">도둑은 밖에서 <span className="text-blue-600 font-black">쪽지</span>를 보고 사장님의 <span className="text-blue-600 font-black">쿠키</span>를 만들어 팔았다 했죠.</p>
                </div>
            )}
            
            {step === 2 && (
                <div className="space-y-4 text-center">
                    <p className="text-2xl font-black text-amber-900 leading-relaxed">이와 비슷한 과정이<br/>우리 세포 안에서도 일어나는데,<br/>한번 비교해서 살펴볼까요?</p>
                </div>
            )}

            {step === 3 && (
                <div className="space-y-4 text-center">
                    <p className="leading-relaxed text-lg text-amber-950 font-bold">쿠키 나라에서 레시피 책을 보관하고 있는 <strong>창고</strong>는 세포의 <span className="text-red-600 font-black text-xl">핵</span>이에요.</p>
                    <p className="leading-relaxed text-lg text-amber-950 font-bold">사장님의 레시피 책은 <span className="text-red-600 font-black text-xl">DNA</span>에 해당하고,<br/>도둑이 옮겨적은 쪽지는 <span className="text-red-600 font-black text-xl">RNA</span>라 할 수 있어요.</p>
                </div>
            )}

            {step === 4 && (
                <div className="space-y-4 text-center">
                    <p className="leading-relaxed text-lg text-amber-950">오늘 우리가 잡은 도둑은 <strong>창고</strong> 안에 들어가서<br/><strong>책</strong>의 일부분을 <strong>쪽지</strong>에 옮겨적었죠?<br/></p>
                    <p className="leading-relaxed text-lg text-amber-950 font-bold">여기서<strong>창고는 핵</strong>, <br/><strong>책은 DNA</strong>, <strong>쪽지는 RNA</strong>와 대응되고,<br/>세포에서 해당되는 이 과정은 <span className="text-red-600 font-black text-2xl">전사</span>라고 해요.</p>
                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-sm text-amber-900 font-bold inline-block mx-auto">
                        * 전사: 핵 속에서, 수많은 DNA 염기서열 중 일부를 RNA로 옮기는 과정<br/>(DNA 유전 정보 &rarr; RNA)
                    </div>
                </div>
            )}

            {step === 5 && (
                <div className="space-y-6 text-center">
                    <div>
                        <p className="font-black text-xl text-indigo-700 mb-2">설명을 떠올리며 아래 모식도의 빈칸을 채워보세요.</p>
                        <p className="leading-relaxed text-sm font-bold text-amber-950">아래 단어를 클릭하고, 단어가 들어갈 것이라 생각되는 모식도의 빈칸을 누르세요</p>
                    </div>
                    <div className="flex flex-wrap gap-3 justify-center">
                        {step5Words.map((word) => (
                            <button key={word} onClick={() => handleWordClick(word as DragWord)} className={`px-5 py-3 rounded-xl font-black text-lg shadow-md transition-all ${selectedWord === word ? 'bg-indigo-600 text-white scale-110' : 'bg-white text-amber-900 border-2 border-amber-200 hover:bg-amber-50'}`}>{word}</button>
                        ))}
                    </div>
                    {filledSlots['nucleus'] && filledSlots['dna'] && filledSlots['rna'] && filledSlots['transcription'] && (
                        <div className="text-green-600 font-black flex items-center justify-center gap-2 text-lg animate-bounce"><Check className="w-6 h-6"/> 정답입니다! 다음으로 넘어가세요.</div>
                    )}
                </div>
            )}
            
            {(step === 6 || step === 7 || step === 8) && (
                 <div className="space-y-4 text-center">
                    {(step === 6) && (
                        <div className="space-y-5">
                            <p className="font-black text-2xl text-green-600">잘했어요!</p>
                            <p className="leading-relaxed text-s text-amber-950">사장님의 레시피는 DNA,<br/>도둑의 쪽지는 RNA와 대응된다는 것을 떠올리며<br/></p>
                            <p className="leading-relaxed text-lg font-bold text-amber-950">DNA의 염기 서열에 대응되는 RNA 염기를<br/>올바르게 짝지어 보세요.</p>
                            <p className="leading-relaxed text-sm font-bold text-amber-950">염기를 클릭하고, 아래에서 해당 염기가 들어갈 것이라 생각되는 빈칸을 누르세요</p>
                            <div className="flex flex-wrap gap-3 justify-center">
                                {step6Words.map((word) => (
                                    <button key={word} onClick={() => handleWordClick(word as DragWord)} className={`w-14 h-14 rounded-xl font-black shadow-md transition-all text-2xl ${selectedWord === word ? 'bg-indigo-600 text-white scale-110' : 'bg-white border-2 border-indigo-200 hover:bg-indigo-50 text-indigo-900'}`}>{word}</button>
                                ))}
                            </div>
                            {filledSlots['rna_1'] && filledSlots['rna_2'] && filledSlots['rna_3'] && filledSlots['rna_4'] && (
                                <div className="text-green-600 font-black flex items-center justify-center gap-2 text-lg animate-bounce"><Check className="w-6 h-6"/> 모두 맞췄어요! 다음으로 넘어가세요.</div>
                            )}
                        </div>
                    )}
                    {step === 7 && (
                        <p className="leading-relaxed text-lg font-bold text-amber-950">
                            잘 해결했어요.<br/>
                            DNA는 두 가닥으로 염기 A, T, G, C로 구성되고,<br/>
                            RNA는 한 가닥으로 염기 A, U, G, C로 구성돼요.
                        </p>
                    )}

                    {step === 8 && (
                        <p className="leading-relaxed text-lg font-bold text-amber-950">
                            DNA의 타이민(T)과 RNA의 유라실(U)은<br/>비슷한 특징을 가져서 똑같이 아데닌(A)에 대응되는 거에요.<br/><br/>
                            DNA에서의 염기 결합과 같이 전사 과정에도<br/>대응되는 염기가 연결된답니다.
                        </p>
                    )}
                </div>
            )}

            {/* 9단계: 번역 개념 */}
            {step === 9 && (
                <div className="space-y-4 text-center">
                    <p className="leading-relaxed text-lg text-amber-950">다음으로 도둑이 쪽지(RNA)를 들고<br/>창고(핵) 밖으로 나가서 쿠키를 만들기 시작했죠?</p>
                    <p className="leading-relaxed text-lg text-amber-950 font-bold">여기서 <strong>쿠키는 단백질</strong>에 대응되며, <br/>세포에서 해당되는 이 과정은 <span className="text-red-600 font-black text-2xl">번역</span>이라고 해요.</p>
                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-sm text-amber-900 font-bold inline-block mx-auto">
                        * 번역: RNA를 이용하여 단백질을 합성하는 과정<br/>(RNA 유전 정보 &rarr; 단백질)
                    </div>
                </div>
            )}

            {/* 10단계: 라이보솜 (구 11단계) */}
            {step === 10 && (
                <div className="space-y-4 text-center">
                    <p className="leading-relaxed text-lg text-amber-950">또한 도둑이 창고 밖으로 쪽지를 들고 나가서<br/>쿠키 기계를 이용하여 쿠키를 만든 것처럼,</p>
                    <p className="leading-relaxed text-lg font-bold text-amber-950">세포에서도 RNA가 핵 밖으로 나가서<br/><strong>세포질</strong>에 있는 쿠키 기계, <span className="text-green-600 font-black text-xl">라이보솜</span>에서 단백질 합성이 일어나요.</p>
                </div>
            )}

            {/* 11단계: 아미노산 1 (구 13단계) */}
            {step === 11 && (
                <div className="space-y-4 text-center">
                    <p className="leading-relaxed text-lg font-bold text-amber-950">아미노산은 <strong>펩타이드 결합</strong>으로 연결되어 단백질을 만들어요.<br/>즉, 쿠키 재료 = <span className="text-amber-600 font-black text-xl">아미노산</span> 이겠죠?</p>
                </div>
            )}

            {/* 12단계: 아미노산 2 (구 14단계) */}
            {step === 12 && (
                <div className="space-y-4 text-center">
                    <p className="leading-relaxed text-lg font-bold text-amber-950">쪽지를 보고 쿠키 재료를 순서대로 알 수 있었던 것과 같이<br/>RNA에는 아미노산의 정보가 순서대로 적혀있어요.<br/><br/>그래서 RNA의 유전정보가 단백질로 전달되는 번역이 일어날 수 있는 거죠.</p>
                </div>
            )}
            
            {/* 13단계: 4개 빈칸 동시 해결 (구 12단계 + 15단계 통합) */}
            {step === 13 && (
                <div className="space-y-6 text-center">
                    <p className="font-black text-xl text-indigo-700 mb-2">설명을 떠올리며 아래 모식도의 빈칸을 채워보세요.</p>
                    <p className="leading-relaxed text-sm font-bold text-amber-950">단어를 클릭하고, 단어가 들어갈 것이라 생각되는 모식도의 빈칸을 누르세요</p>
                    <div className="flex flex-wrap gap-3 justify-center">
                        {step13Words.map((word) => (
                            <button key={word} onClick={() => handleWordClick(word as DragWord)} className={`px-5 py-3 rounded-xl font-black text-lg shadow-md transition-all ${selectedWord === word ? 'bg-indigo-600 text-white scale-110' : 'bg-white text-amber-900 border-2 border-amber-200 hover:bg-amber-50'}`}>{word}</button>
                        ))}
                    </div>
                     {filledSlots['protein'] && filledSlots['translation'] && filledSlots['ribosome'] && filledSlots['amino'] && (
                        <div className="text-green-600 font-black flex items-center justify-center gap-2 text-lg animate-bounce"><Check className="w-6 h-6"/> 완벽해요! 모두 맞췄습니다.</div>
                    )}
                </div>
            )}
            
            {step === 16 && (
                <div className="space-y-5 text-center">
                    <p className="leading-relaxed text-lg font-bold text-amber-950">우리가 재료를 찾을 때 알파벳 3개씩 묶어서 표를 보고 찾았죠?<br/>이 표는 사실 <strong>RNA의 염기 조합으로 만들어진 <span className="text-red-600 font-black text-xl">코돈표</span></strong>예요.<br/><br/>우리가 봤던 표에서의 알파벳은 <span className="text-red-600 font-black text-xl">RNA의 염기</span>였고,<br/>재료들은 <span className="text-red-600 font-black text-xl">아미노산</span>의 자리에 쓰여있던 거에요.</p>
                    
                </div>
            )}

            {step === 17 && <div className="space-y-4 text-center"><p className="leading-relaxed text-lg font-bold text-amber-950">이때, 아미노산 하나를 의미하는 RNA의 염기 세 쌍을 <span className="text-red-600 font-black text-xl">코돈</span>이라고 해요.</p><p className="leading-relaxed text-lg font-bold text-amber-950">그리고 이에 대응하는 DNA의 염기 세 쌍은 <span className="text-red-600 font-black text-xl">3염기조합</span>이라고 부른답니다.</p>
            <button onClick={() => setShowWhyStep16(true)} className="flex items-center justify-center gap-2 mx-auto bg-amber-100 px-5 py-3 rounded-xl text-amber-900 font-black hover:bg-amber-200 transition-all shadow-sm">
                        <HelpCircle className="w-6 h-6"/> 왜 3글자씩 묶었을까요?
                    </button>
                    {showWhyStep16 && (
                        <div className="bg-white border-2 border-amber-200 p-4 rounded-xl text-sm font-bold text-amber-950 shadow-md inline-block text-left mt-2">
                            우리 몸의 아미노산은 20종류인데, 염기는 4종류뿐이라서 그래요.<br/>- 1개 염기로 표현: 4가지 (부족)<br/>- 2개 염기로 표현: 4 x 4 = 16가지 (부족)<br/>- 3개 염기로 표현: 4 x 4 x 4 = 64가지 (충분!)
                        </div>
                    )}
            </div>}
            
            {step === 18 && (
                <div className="space-y-6 text-center">
                    <p className="font-black text-xl text-indigo-700 mb-2">설명을 떠올리며 아래의 빈칸을 채워보세요.</p>
                    <p className="leading-relaxed text-sm font-bold text-amber-950">단어를 클릭하고, 아래에서 단어가 들어갈 것이라 생각되는 빈칸을 누르세요</p>
                     <div className="flex flex-wrap gap-3 justify-center">
                        {step18Words.map((word) => (
                            <button key={word} onClick={() => handleWordClick(word as DragWord)} className={`px-5 py-3 rounded-xl font-black text-lg shadow-md transition-all ${selectedWord === word ? 'bg-indigo-600 text-white scale-110' : 'bg-white text-amber-900 border-2 border-amber-200 hover:bg-amber-50'}`}>{word}</button>
                        ))}
                    </div>
                </div>
            )}
            
            {step === 19 && (
                <div className="space-y-4 text-center">
                    <p className="text-3xl font-black text-green-600 mb-2">오늘의 학습 완료!</p>
                    <p className="text-xl font-bold text-amber-950">쿠키 나라를 기억하며<br/>전사, 번역 과정을 마스터했길 바라요.</p>
                </div>
            )}
        </div>

        {/* 네비게이션 버튼 (말풍선 바로 아래) */}
        <div className="mt-3 flex justify-between items-center w-full px-4">
            {/* [수정] 12, 15를 지우고 13으로 통합 */}
            {[5, 13, 18].includes(step) ? (
                <button onClick={() => prevStep(step === 5 ? 3 : step === 13 ? 9 : 16)} className="flex items-center text-amber-900 hover:text-amber-700 font-black bg-white px-5 py-3 rounded-xl shadow-md border-2 border-amber-200 transition-all">
                    <ArrowLeft className="w-5 h-5 mr-2"/> 다시 설명 보기
                </button>
            ) : <div></div>}
            
            <div className="ml-auto">
                 {/* [수정] 12, 15를 지우고 13단계 조건(4개 단어 모두 충족)으로 통합 */}
                 { !((step === 5 && (!filledSlots['nucleus'] || !filledSlots['dna'] || !filledSlots['rna'] || !filledSlots['transcription'])) ||
                    (step === 6 && (!filledSlots['rna_1'] || !filledSlots['rna_2'] || !filledSlots['rna_3'] || !filledSlots['rna_4'])) ||
                    (step === 13 && (!filledSlots['protein'] || !filledSlots['translation'] || !filledSlots['ribosome'] || !filledSlots['amino'])) ||
                    (step === 18 && (!filledSlots['codon'] || !filledSlots['triplet']))
                    ) && (
                    <button onClick={nextStep} className="px-5 py-2 bg-amber-900 hover:bg-amber-800 text-white rounded-2xl font-black text-xl shadow-lg flex items-center gap-3 transition-all border-b-[6px] border-amber-950 active:border-b-0 active:translate-y-[6px]">
                        {step === 19 ? '최종 정리 보기' : '다음'} <ArrowRight className="w-6 h-6" />
                    </button>
                 )}
            </div>
        </div>
      </div>
    );
  };

// --------------------------------------------------------------------------------
  // [하단 패널] 모식도 다이어그램 렌더링
  // --------------------------------------------------------------------------------
  const renderDiagram = () => {
    // 배경 요소들이 흐려져야 하는 단계
    const isDimmed = [6, 11, 16, 17, 18].includes(step);

    return (
      <div className="relative w-full h-[380px] bg-amber-50 rounded-3xl shadow-inner border-4 border-amber-200 overflow-hidden">
        
        {/* 전체 배경 및 디밍 효과 */}
        <div className={`absolute inset-0 w-full h-[380px] transition-opacity duration-500 ${isDimmed ? 'opacity-10 pointer-events-none' : 'opacity-100'}`}>
            
            <div className="absolute inset-0 z-0">
                <img src="/images/programs/gene-flow-rpg/bg-bakery.png" className="w-full h-full object-cover opacity-30" />
            </div>

            {/* 1. 핵 (Nucleus) - 왼쪽 */}
            <div className="absolute top-4 left-4 w-[280px] h-[280px] rounded-full border-4 border-amber-900/30 z-10 overflow-hidden shadow-xl">
                <div className="absolute inset-0 z-0"><img src="/images/programs/gene-flow-rpg/bg-room.png" className="w-full h-full object-cover opacity-50" /></div>
                
                {/* [수정 포인트] 글씨가 있는 모든 곳에 bg-white/95 박스를 씌우고 비유 단어 추가 */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-blue-50 px-4 py-1.5 rounded-full shadow-md text-center min-w-[130px] border border-blue">
                    <span className="font-black text-amber-950 text-sm">창고 ( {checkSlot('nucleus', '핵', 5)} )</span>
                </div>

                <div className="absolute top-[60px] left-[70px] z-20 flex items-center gap-3 bg-white/95 px-3 py-2 rounded-2xl shadow-md border border-amber-100">
                    <img src="/images/programs/gene-flow-rpg/book.png" className="w-10 h-10 object-contain drop-shadow-md shrink-0" />
                    <div className="font-black text-amber-950 text-xs text-left leading-tight">사장님의 책<br/>( {checkSlot('dna', 'DNA', 5)} )</div>
                </div>
                
                <div className="absolute top-[135px] left-[20px] z-20 flex items-center gap-2 bg-white/90 px-3 py-1.5 rounded-xl shadow-sm border border-amber-50">
                    <span className="text-xs font-black text-amber-700">옮겨 쓰기 ( {checkSlot('transcription', '전사', 5)} )</span>
                    <ArrowRight className="rotate-90 text-amber-600 w-6 h-6" />
                </div>

                <div className="absolute top-[190px] left-[70px] z-20 flex items-center gap-3 bg-white/95 px-3 py-2 rounded-2xl shadow-md border border-amber-100">
                    <img src="/images/programs/gene-flow-rpg/paper.png" className="w-10 h-10 object-contain drop-shadow-md shrink-0" />
                    <div className="font-black text-amber-950 text-xs text-left leading-tight">도둑의 쪽지<br/>( {checkSlot('rna', 'RNA', 5)} )</div>
                </div>
            </div>

            {/* 2. 연결부 (도둑) */}
            <div className="absolute top-[195px] left-[260px] z-0 flex items-center">
                <ArrowRight className="text-amber-600 w-6 h-6" />
                <img src="/images/programs/gene-flow-rpg/thief.png" className="w-16 h-16 object-contain animate-bounce-slow drop-shadow-xl" />
                <ArrowRight className="text-amber-600 w-6 h-6" />
            </div>

            {/* 3. 세포질 & 라이보솜 - 오른쪽 */}


            <div className="absolute top-[100px] left-[357px] w-[280px] h-[250px] z-10 bg-amber-50/20 rounded-2xl border-2 border-dashed border-amber-500">
            </div>

            <div className="absolute top-[60px] left-[500px] w-[170px] -translate-x-1/2 z-20 bg-blue-50 p-3 rounded-2xl shadow-md border border-blue flex items-center gap-2 w-[85%]">
                <img src="/images/programs/gene-flow-rpg/oven.png" className="w-[160px] h-12 object-contain drop-shadow-md" />
                <div className="text-xs font-black text-amber-950 text-center">쿠키 기계( {checkSlot('ribosome', '라이보솜', 13)} )</div>
            </div>

            <div className="absolute top-[155px] left-[500px] -translate-x-1/2 z-20 w-[185px] bg-white/95 px-4 py-2 rounded-xl shadow-md border border-amber-100 text-center">
                    <span className="font-black text-amber-950 text-sm">쿠키 재료 ( {checkSlot('amino', '아미노산', 13)} )</span>
                </div>

            <div className="absolute top-[210px] left-[380px] z-20 flex items-center gap-2 bg-white/90 px-3 py-1.5 rounded-xl shadow-sm border border-amber-50">
                    <span className="text-xs font-black text-amber-700">쿠키 굽기 ( {checkSlot('translation', '번역', 13)} )</span>
                    <ArrowRight className="rotate-90 text-amber-600 w-5 h-5" />
                </div>

                <div className="absolute top-[260px] left-[500px] -translate-x-1/2 z-20 flex items-center gap-3 w-[170px] bg-white/95 px-4 py-2 rounded-full shadow-lg border border-amber-100">
                     <img src="/images/programs/gene-flow-rpg/cookie.png" className="w-12 h-12 object-contain drop-shadow-md shrink-0" />
                     <div className="font-black text-amber-950 text-sm text-left leading-tight">완성된 쿠키<br/>( {checkSlot('protein', '단백질', 13)} )</div>
                </div>

        </div>

        {/* ============================================================
            [오버레이 레이어] - isDimmed 바깥에 배치하여 클릭 가능하게 유지
           ============================================================ */}
        
        {/* Step 6 오버레이 (RNA 빈칸 채우기) */}
        {step === 6 && (
            <div className="absolute inset-0 z-30 bg-black/50 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">
                {/* 힌트가 잘리지 않도록 max-w-lg로 너비를 늘렸습니다 */}
                <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-lg w-full flex flex-col gap-6 relative overflow-hidden">
                    <div className="flex justify-between items-center border-b-2 border-amber-100 pb-4">
                        <h3 className="font-black text-2xl text-amber-900">RNA 염기 짝지어보기</h3>
                        <button onClick={() => setShowHintStep6(true)} className="text-sm bg-amber-100 text-amber-900 px-4 py-2 rounded-xl hover:bg-amber-200 font-bold shadow-sm transition-colors shrink-0">
                            힌트
                        </button>
                    </div>

                    {showHintStep6 && (
                        <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-sm p-8 flex flex-col justify-center animate-fade-in">
                            {/* 닫기(X) 버튼 */}
                            <button 
                                onClick={() => setShowHintStep6(false)} 
                                className="absolute top-5 right-5 w-8 h-8 bg-gray-200 text-gray-600 rounded-full font-black hover:bg-gray-300 flex items-center justify-center text-lg transition-colors"
                            >
                                ✕
                            </button>
                            
                            <div className="bg-white p-5 rounded-2xl border-2 border-amber-100 shadow-sm flex flex-col gap-4">
                                {/* 힌트 1: 레시피 (DNA) */}
                                <div className="flex items-center gap-5">
                                    <div className="bg-[#6b350f] text-white font-bold px-2 py-1.5 rounded-lg w-30 text-center text-sm shrink-0">레시피(DNA)</div>
                                    <div className="font-mono font-black text-xl tracking-[0.2em] text-amber-950 flex">
                                        <span>T</span><span className="text-red-500 underline decoration-2 underline-offset-4">A</span><span>C</span><span>T</span><span>G</span><span>C</span><span>C</span><span className="text-red-500 underline decoration-2 underline-offset-4">A</span>
                                    </div>
                                </div>
                                {/* 힌트 2: DNA 반대 가닥 */}
                                <div className="flex items-center gap-5">
                                    <div className="bg-[#fef3c7] border border-amber-600 text-amber-800 font-bold px-2 py-1.5 rounded-lg w-30 text-center text-sm shrink-0">DNA 반대 가닥</div>
                                    <div className="font-mono font-black text-xl tracking-[0.2em] text-amber-950 flex">
                                        <span>A</span><span className="text-blue-600 underline decoration-2 underline-offset-4">T</span><span>G</span><span>A</span><span>C</span><span>G</span><span>G</span><span className="text-blue-600 underline decoration-2 underline-offset-4">T</span>
                                    </div>
                                </div>
                                {/* 힌트 3: 도둑의 쪽지 */}
                                <div className="flex items-center gap-5">
                                    <div className="bg-[#fbbf24] text-amber-950 font-bold px-2 py-1.5 rounded-lg w-30 text-center text-sm shrink-0">도둑의 쪽지(RNA)</div>
                                    <div className="font-mono font-black text-xl tracking-[0.2em] text-amber-950 flex">
                                        <span>A</span><span className="text-purple-600 underline decoration-2 underline-offset-4">U</span><span>G</span><span>A</span><span>C</span><span>G</span><span>G</span><span className="text-purple-600 underline decoration-2 underline-offset-4">U</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col items-center gap-5 mt-2">
                        {/* 문제: DNA 영역 */}
                        <div className="flex items-center gap-4 w-full justify-center">
                            <span className="font-black text-gray-500 w-20 text-right text-xl">DNA</span>
                            <div className="flex gap-3">
                                {['A','T','G','C'].map(b => (
                                    <div key={b} className="w-14 h-14 border-2 border-gray-200 bg-gray-50 flex items-center justify-center font-bold text-gray-400 rounded-xl shadow-sm text-2xl">{b}</div>
                                ))}
                            </div>
                        </div>

                        <div className="flex w-full justify-center pl-24">
                            <ArrowRight className="rotate-90 text-amber-500 w-8 h-8" />
                        </div>

                        {/* 문제: RNA 빈칸 영역 (정답: U, A, C, G) */}
                        <div className="flex items-center gap-4 w-full justify-center">
                            <span className="font-black text-red-600 w-20 text-right text-xl">RNA</span>
                            <div className="flex gap-3 text-2xl">
                                {renderBaseSlot('rna_1', 'U')}
                                {renderBaseSlot('rna_2', 'A')}
                                {renderBaseSlot('rna_3', 'C')}
                                {renderBaseSlot('rna_4', 'G')}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* Step 11 오버레이 (펩타이드 결합 시각화) */}
        {step === 11 && (
             <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">
                <div className="bg-white p-8 rounded-3xl shadow-2xl flex items-center gap-10">
                    <div className="text-center">
                        <div className="flex items-center gap-1 mb-4">
                            <div className="w-14 h-14 rounded-full bg-red-400 shadow-inner flex items-center justify-center text-white text-sm font-bold">아미노산</div>
                            <div className="h-1.5 w-8 bg-gray-400"></div>
                            <div className="w-14 h-14 rounded-full bg-yellow-400 shadow-inner flex items-center justify-center text-white text-sm font-bold">아미노산</div>
                            <div className="h-1.5 w-8 bg-gray-400"></div>
                            <div className="w-14 h-14 rounded-full bg-blue-400 shadow-inner flex items-center justify-center text-white text-sm font-bold">아미노산</div>

                            <div className="absolute top-43 left-44 w-[1%] h-13 border-l-2 border-b-2 border-dashed border-blue-500 after:absolute after:bottom-0"></div>
                            <div className="absolute top-43 right-102 w-[1%] h-13 border-r-2 border-b-2 border-dashed border-blue-500 after:absolute after:bottom-0"></div>
                        </div>
                        <div className="text-sm font-black text-indigo-700">펩타이드 결합</div>
                    </div>
                    <ArrowRight className="text-gray-400 w-10 h-10" />
                    <div className="text-center relative">
                        <img src="/images/programs/gene-flow-rpg/cookie.png" className="w-28 h-28 object-contain drop-shadow-xl" />
                        <div className="font-black text-amber-900 mt-4 text-lg">단백질 (쿠키)</div>
                    </div>
                </div>
             </div>
        )}

        {/* Step 16 오버레이 (코돈표 시각화) */}
        {step === 16 && (
             <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">
                <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90%] overflow-y-auto border-4 border-amber-200">
                    <h3 className="font-black text-2xl text-center mb-6 text-amber-900">암호 해석표와 코돈표</h3>
                    <div className="grid grid-cols-2 gap-6">
                        <div className="border-2 border-amber-200 rounded-xl p-4 text-center bg-amber-50 shadow-sm">
                            <div className="text-sm font-black text-amber-800 mb-3 border-b border-amber-200 pb-2">게임용 (재료)</div>
                            <div className="text-xs space-y-2 font-bold text-gray-700">
                                <div className="bg-white p-1 rounded">UUU = 꿀</div>
                                <div className="bg-white p-1 rounded text-red-600">AUG = 시작</div>
                                <div className="bg-white p-1 rounded">...</div>
                            </div>
                        </div>
                        <div className="border-2 border-blue-200 rounded-xl p-4 text-center bg-blue-50 shadow-sm">
                            <div className="text-sm font-black text-blue-800 mb-3 border-b border-blue-200 pb-2">실제 (아미노산)</div>
                            <div className="text-xs space-y-2 font-bold text-gray-700">
                                <div className="bg-white p-1 rounded">UUU = 페닐알라닌</div>
                                <div className="bg-white p-1 rounded text-red-600">AUG = 메싸이오닌</div>
                                <div className="bg-white p-1 rounded">...</div>
                            </div>
                        </div>
                    </div>
                </div>
             </div>
        )}

        {/* Step 17, 18 오버레이 (코돈 / 3염기조합) */}
        {(step === 17 || step === 18) && (
             <div className="absolute inset-0 z-30 bg-indigo backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">

                     {/* DNA 영역 카드 */}
                     <div className="flex items-center justify-between bg-indigo-50/50 p-4 mb-7 w-130 rounded-2xl border border-indigo-100 shadow-sm relative">
                         <div className="flex items-center gap-4">
                             <div className="bg-indigo-600 text-white font-black px-3 py-2 rounded-xl text-center text-sm shadow-md w-24 leading-tight">
                                 DNA<br/><span className="text-[10px] font-medium text-indigo-200">원본</span>
                             </div>
                             
                             {/* 염기 3개 묶음 표시 */}
                             <div className="flex gap-1 bg-white p-3 rounded-xl shadow-inner border border-indigo-100 relative mt-3">
                                 <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-bold text-indigo-500 bg-white px-3 py-0.5 rounded-full border border-indigo-200 shadow-sm whitespace-nowrap">
                                     3개씩 한 묶음
                                 </div>
                                 {['T','A','C'].map(b => (
                                     <div key={b} className="w-12 h-14 bg-indigo-50 flex items-center justify-center font-black text-2xl text-indigo-700 rounded-lg border-2 border-indigo-200 shadow-sm">{b}</div>
                                 ))}
                             </div>
                             {/* 염기 3개 묶음 표시 */}
                             <div className="flex gap-1 bg-white p-3 rounded-xl shadow-inner border border-indigo-100 relative mt-3">
                                 <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-bold text-indigo-500 bg-white px-3 py-0.5 rounded-full border border-indigo-200 shadow-sm whitespace-nowrap">
                                     3개씩 한 묶음
                                 </div>
                                 {['T','G','C'].map(b => (
                                     <div key={b} className="w-12 h-14 bg-indigo-50 flex items-center justify-center font-black text-2xl text-indigo-700 rounded-lg border-2 border-indigo-200 shadow-sm">{b}</div>
                                 ))}
                             </div>
                         </div>
                         <div className="flex items-center justify-center min-w-[120px]">
                             {step === 18 ? checkSlot('triplet', '3염기조합', 18) : null}
                         </div>
                     </div>
                     
                     {/* 연결 화살표 */}
                     <div className="flex justify-center mb-3 -my-5 z-10">
                         <div className="bg-white rounded-full p-2 shadow-md border border-amber-200">
                             <ArrowRight className="rotate-90 text-amber-500 w-8 h-8"/>
                         </div>
                     </div>
                     
                     {/* RNA 영역 카드 */}
                     <div className="flex items-center justify-between bg-red-50/50 p-4 w-130 rounded-2xl border border-red-100 shadow-sm relative">
                         <div className="flex items-center gap-4">
                             <div className="bg-red-600 text-white font-black px-3 py-2 rounded-xl text-center text-sm shadow-md w-24 leading-tight">
                                 RNA<br/><span className="text-[10px] font-medium text-red-200">복사본</span>
                             </div>
                             
                             {/* 염기 3개 묶음 표시 */}
                             <div className="flex gap-1 bg-white p-3 rounded-xl shadow-inner border border-red-100 relative mt-3">
                                 <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-bold text-red-500 bg-white px-3 py-0.5 rounded-full border border-red-200 shadow-sm whitespace-nowrap">
                                     3개씩 한 묶음
                                 </div>
                                 {['A','U','G'].map(b => (
                                     <div key={b} className="w-12 h-14 bg-red-50 flex items-center justify-center font-black text-2xl text-red-600 rounded-lg border-2 border-red-200 shadow-sm">{b}</div>
                                 ))}
                             </div>
                             <div className="flex gap-1 bg-white p-3 rounded-xl shadow-inner border border-red-100 relative mt-3">
                                 <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-bold text-red-500 bg-white px-3 py-0.5 rounded-full border border-red-200 shadow-sm whitespace-nowrap">
                                     3개씩 한 묶음
                                 </div>
                                 {['A','C','G'].map(b => (
                                     <div key={b} className="w-12 h-14 bg-red-50 flex items-center justify-center font-black text-2xl text-red-600 rounded-lg border-2 border-red-200 shadow-sm">{b}</div>
                                 ))}
                             </div>
                         </div>
                         <div className="flex items-center justify-center min-w-[120px]">
                             {step === 18 ? checkSlot('codon', '코돈', 18) : null}
                         </div>
                     </div>

                </div>
            
        )}
      </div>
    );
  };

  // --------------------------------------------------------------------------------
  // [메인 렌더링] 최종 화면 (Step 20) 분기 처리
  // --------------------------------------------------------------------------------
  if (step === 20) {
      return (
          <div className="flex flex-col items-center w-full h-full justify-center animate-fade-in p-8 overflow-y-auto rounded-2xl pt-18 bg-[#FFF8E7]">
            
            <div className="bg-white p-6 rounded-3xl shadow-2xl border-4 border-amber-900 w-full max-w-3xl relative shrink-0">
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-amber-900 text-white px-10 py-3 rounded-full font-black text-2xl shadow-lg border-4 border-white">
                    최종 학습 포인트
                </div>
                
                <div className="space-y-6 mt-7">
                    <div className="bg-amber-50 p-5 rounded-2xl border-2 border-amber-200 shadow-inner">
                        {/* 아이템이 2개이므로 간격을 space-y-8로 살짝 넓혀주어 여유를 주었습니다 */}
                        <ul className="space-y-3 text-lg font-bold text-amber-950 w-full px-2">
    
    {/* 1. 전사 카드 */}
    <li className="flex gap-6 items-center bg-red-50/50 p-3 rounded-[2rem] border border-red-100 shadow-sm transition-all hover:shadow-md">
        <div className="flex flex-col items-center justify-center bg-gradient-to-br from-red-400 to-red-600 text-white font-black px-4 py-4 rounded-2xl text-2xl shadow-lg shrink-0 w-27 h-23 tracking-tighter">
            <span className="text-xs opacity-80 mb-1 font-medium">Step 1</span>
            전사
        </div>
        <div className="leading-relaxed break-keep text-left flex-1 py-1">
            핵 안에서 <strong className="text-indigo-700 underline decoration-4 underline-offset-4 mx-0.5">DNA</strong>의 정보를 <strong className="text-red-600 underline decoration-4 underline-offset-4 mx-0.5">RNA</strong>로 복사하는 과정
        </div>
    </li>
    
    {/* 2. 번역 카드 */}
    <li className="flex gap-6 items-center bg-green-50/50 p-3 rounded-[2rem] border border-green-100 shadow-sm transition-all hover:shadow-md">
        <div className="flex flex-col items-center justify-center bg-gradient-to-br from-green-500 to-green-700 text-white font-black px-4 py-4 rounded-2xl text-2xl shadow-lg shrink-0 w-27 h-23 tracking-tighter">
            <span className="text-xs opacity-80 mb-1 font-medium">Step 2</span>
            번역
        </div>
        <div className="leading-relaxed break-keep text-left flex-1 py-1">
            핵 밖의 <strong className="text-amber-700 underline decoration-4 underline-offset-4 mx-0.5">라이보솜</strong>에서 <strong className="text-red-600 underline decoration-4 underline-offset-4 mx-0.5">RNA</strong>의 정보를 이용하여 <strong className="text-green-700 underline decoration-4 underline-offset-4 mx-0.5">단백질</strong>을 합성하는 과정
        </div>
    </li>

</ul>
                    </div>
                </div>

                <button 
                    onClick={onRestart} 
                    className="w-full mt-8 py-4 bg-amber-900 hover:bg-amber-800 text-white rounded-2xl font-black text-xl flex items-center justify-center gap-3 shadow-xl transition-all border-b-[6px] border-amber-950 active:border-b-0 active:translate-y-[6px]"
                >
                    <RefreshCcw className="w-6 h-6" /> 처음부터 다시하기
                </button>
            </div>
        </div>
      );
  }

  // --------------------------------------------------------------------------------
  // [메인 렌더링] 일반 화면 (상단: 텍스트 / 하단: 모식도)
  // --------------------------------------------------------------------------------
  return (
    <div className="w-full h-full flex flex-col items-center justify-start p-6 gap-5 animate-fade-in relative overflow-y-auto rounded-2xl bg-[#FFF8E7]">
        
        {/* [수정] 오답 에러 메시지 (화면 중앙 고정 플로팅) fixed -> absolute 로 변경 */}
        {isError && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white font-black bg-red-600 px-8 py-4 rounded-2xl border-4 border-white shadow-2xl animate-shake z-50 text-xl whitespace-nowrap">
                다시 생각해보세요
            </div>
        )}

        {/* 1. 상단: 텍스트 패널 (말풍선 및 문제) */}
        <div className="w-full max-w-[700px] shrink-0 z-20">
            {renderTextPanel()}
        </div>

        {/* 2. 하단: 모식도 다이어그램 */}
        <div className="relative w-full max-w-[700px] h-[400px] shrink-0 z-10">
            {renderDiagram()}
        </div>

    </div>
  );
}
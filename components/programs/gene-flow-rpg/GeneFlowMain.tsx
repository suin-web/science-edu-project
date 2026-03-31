"use client";

import React, { useState, useEffect } from 'react';
import { BookOpen, Play, ArrowRight, Star, RefreshCcw } from 'lucide-react'; 

import RecipeQuest from './RecipeQuest'; 
import FindThiefQuest from './FindThiefQuest';
import BakingQuest from './BakingQuest';
import GameConclusion from './GameConclusion';

const GAME_DATA = {
  title: "세포 내 정보의 흐름 RPG",
  story: {
    intro_welcome: {
      title: "쿠키 나라에 오신 것을 환영합니다!",
      text: "이곳은 세포가 단백질을 만드는 과정과 \n똑같은 방법으로 쿠키를 만드는 신비한 곳입니다.\n\n오늘 여러분은 이곳의 일일 조수가 되어,\n최고의 쿠키(단백질)가 어떻게 만들어지는지\n직접 경험하고 배워볼 거예요!"
    },
    intro_problem_1: {
      title: "곤경에 빠진 사장님",
      text: "그런데 가게 분위기가 심상치 않습니다.\n사장님이 울고 계시네요."
    },
    intro_problem_2: {
      title: "사장님의 고민",
      text: "\"최근 제 쿠키와 비슷한 맛의 쿠키가 많이 나오고 있어요.\n제 쿠키는 재료 넣는 순서가 중요해서 따라하기 어려운데 말이죠..\""
    },
    intro_problem_3: {
      title: "사건의 전말",
      text: "\"쿠키 재료를 암호로 바꾸어 만든 레시피 책을 창고에 놓았는데,\n 누가 일부를 보고 적어서 나간 모양이에요.\n좀 도와줄 수 있나요..?\""
    },
    story_warehouse_1: {
      text: "\"이제 어떻게 증거를 찾아내죠?\n우선 사장님의 레시피 책 보관 창고를 살펴봅시다.\""
    },
    story_warehouse_2: {
      text: "\"방금 도둑이 도망가면서 무언가 떨어뜨렸어요.\""
    },
    story_compare_1: {
      text: "\"레시피를 옮겨적은 것 같은데...\n사장님의 레시피 책과 비교해봅시다.\""
    },
    story_compare_2: {
      text: "\"앗, 도움이 될 것 같아 말하자면\n제 레시피 책은 DNA 염기 서열을 참고로 만들었어요.\n\n쓰여있는 내용을 반대쪽 DNA 가닥의 염기 배치로 바꾸어서\n비교해보는 것도 좋을 것 같아요.\""
    },
    story_transition_1: {
      text: "\"잘했어요!\n그럼 사장님의 레시피를 해석한 것이\n도둑의 쪽지에 적혀있는 것과 일치하는지 한번 확인해볼까요?\""
    },
    story_evidence_1: {
      text: "\"잘 해석했군요. 이 쪽지는 충분히 증거가 될 수 있어요.\""
    },
    story_evidence_2: {
      text: "\"사실 쿠키 재료를 순서대로 넣어 쿠키를 만들어주는 기계는\nT를 이해하지 못해서 앞에 나온 것처럼 U로 바꾸어 써서 넣는 거에요.\""
    },
    story_evidence_3: {
       text: "\"그럼요. 그럼 이제 도둑이 있을만한\n쿠키 만들어주는 기계가 있는 곳으로 가볼까요?\n기계는 지금 우리가 있는 레시피 책 보관 창고 바깥에 있어요.\""
    },
    story_catch_1: {
       text: "도둑 발견!!!" 
    },
    story_catch_2: {
       text: "\"고마워요. 덕분에 도둑을 잡았어요.\n보답으로 쿠키 기계에 재료 넣는 순서를 해석해서\n 쿠키를 만드는 방법을 알려줄게요.\""
    },
    story_how_to_bake: {
       text: "쿠키를 만들려면 이 기계에 재료를 순서대로 넣어야해요.\n\n재료 하나는 도둑이 옮겨적은 쪽지의 알파벳을 세개씩 떼어내어\n알파벳 조합으로 찾으면 됩니다."
    },
  },
  sequences: {
    dna_original: "TACTGCCAGTCTATAACT",
    dna_complementary: "ATGACGGTCAGATATTGA",
    rna_thief: "AUGACGGUCAGAUAUUGA"
  },
  codon_table: [
    { codon: "AUG", name: "시작", type: "start" },
    { codon: "ACG", name: "블루베리", type: "ingredient" },
    { codon: "GUC", name: "크림치즈", type: "ingredient" },
    { codon: "AGA", name: "시나몬 가루", type: "ingredient" },
    { codon: "UAU", name: "별사탕", type: "ingredient" },
    { codon: "UGA", name: "끝", type: "stop" }
  ]
};

export default function GeneFlowMain() {
  const [step, setStep] = useState<
  'intro_welcome' | 'intro_problem_1' | 'intro_problem_2' | 'intro_problem_3' |
  'story_warehouse_1' | 'story_warehouse_2' | 'story_compare_1' | 'story_compare_2' |
  'activity1' | 'story_transition_1' |'activity2' |
  'story_evidence_1' | 'story_evidence_2' | 'story_evidence_3' | 'story_catch_1' | 'story_catch_2' |
  'story_how_to_bake' |
  'activity3' | 'conclusion'>('intro_welcome');
  
  const gameData = GAME_DATA; 

  // 화면 크기에 따른 스케일 비율 계산 로직 추가
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      const baseWidth = 896;  // 컨테이너 고정 너비
      const baseHeight = 700; // 컨테이너 고정 높이
      
      const paddingX = 40; // 좌우 최소 여백
      const paddingY = 80; // 상하 최소 여백 (위아래로 너무 꽉 차지 않게 여유를 줌)
      
      // 가로 비율과 세로 비율을 각각 계산
      const scaleX = (width - paddingX) / baseWidth;
      const scaleY = (height - paddingY) / baseHeight;
      
      // 가로, 세로 중 '더 많이 좁아진 쪽(더 작은 숫자)'을 기준으로 축소! (최대 1배까지만)
      const finalScale = Math.min(scaleX, scaleY, 1);
      
      setScale(finalScale);
    };

    handleResize(); // 초기 로드 시 한 번 실행
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getBackgroundImage = () => {
    if (['intro_welcome', 'intro_problem_1', 'intro_problem_2', 'intro_problem_3'].includes(step)) {
      return "/images/programs/gene-flow-rpg/bg-intro.png";
    }
    if (['story_warehouse_1', 'story_warehouse_2', 'story_compare_1', 'story_compare_2', 'activity1', 'story_transition_1', 'activity2', 'story_evidence_1', 'story_evidence_2', 'story_evidence_3'].includes(step)) {
      return "/images/programs/gene-flow-rpg/bg-room.png";
    }
    if (['story_catch_1', 'story_catch_2', 'story_how_to_bake', 'activity3'].includes(step)) {
      return "/images/programs/gene-flow-rpg/bg-bakery.png";
    }
    return null; 
  };

  const bgImage = getBackgroundImage();

  return (
    // 1. 최상단 컨테이너: 그냥 가운데 정렬만 해주는 역할 (기존에 줬던 margin-top 유지)
    <div className="w-full flex justify-center pt-13">
      
      {/* 2. [마법의 래퍼] 스케일(비율)에 맞춰 너비와 높이가 정확히 계산되는 투명 박스 */}
      <div 
        style={{ 
          width: `${896 * scale}px`, 
          height: `${700 * scale}px`, 
          position: 'relative' 
        }}
      >
        {/* 3. 실제 게임 화면: origin-top-left(왼쪽 위 모서리)를 기준으로 고정시키고 줄어듦 */}
        <div 
          className="absolute top-0 left-0 w-[896px] h-[700px] shrink-0 origin-top-left font-sans rounded-2xl shadow-2xl border border-amber-950 bg-[#FFF8E7] flex flex-col overflow-hidden"
          style={{ transform: `scale(${scale})` }}
        >
          <header className="relative z-20 flex items-center justify-between border-b border-amber-900/10 px-6 py-3 bg-amber-950 shadow-md shrink-0">
            <h1 className="text-lg font-bold text-amber-100 flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-amber-700" />
              {gameData.title}
            </h1>
            <div className="px-5 py-1.5 bg-amber-100 border border-amber-200 text-amber-900 rounded-full text-sm font-bold shadow-sm transition-all">
              {step === 'conclusion' ? '학습 정리' : step.startsWith('intro') ? '프롤로그' : '미션 진행 중'}
            </div>
          </header>

          <main 
            className="relative z-10 flex-1 flex flex-col items-center justify-center text-center p-8 overflow-y-auto"
            style={bgImage ? {
              backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0.5)), url(${getBackgroundImage()})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
              backgroundAttachment: 'scroll'
            } : {}}
          >
          {step === 'intro_welcome' && (
            <div className="animate-fade-in flex flex-col items-center w-full max-w-2xl py-10"> 
                <div className="bg-white p-10 rounded-3xl shadow-xl border border-amber-900 w-full text-center">
                        <h2 className="text-2xl font-black text-amber-900 mb-6 pb-3 border-b border-amber-900 inline-block px-4">
                            {gameData.story.intro_welcome.title}
                        </h2>
                        <p className="text-amber-950 leading-relaxed text-lg whitespace-pre-wrap font-medium">
                            {gameData.story.intro_welcome.text}
                        </p>
                    </div>

              <button
                onClick={() => setStep('intro_problem_1')}
                className="mt-12 px-10 py-4 bg-amber-900 hover:bg-amber-800 text-white rounded-2xl font-extrabold text-xl transition-all flex items-center gap-3 border-b-[6px] border-amber-950 active:border-b-0 active:translate-y-[6px]"
              >
                사장님 만나러 가기 <ArrowRight className="w-6 h-6" />
              </button>
            </div>
          )}

          {step === 'intro_problem_1' && (
            <div className="animate-fade-in flex flex-col items-start w-full mt-auto relative p-6 pb-12">
              <div className="h-80 shrink-0 ml-10 z-0 relative">
                  <img src="/images/programs/gene-flow-rpg/chef-sad.png" alt="요리사" className="h-full w-auto object-contain drop-shadow-xl" />
              </div>
              <div className="bg-white/95 p-8 rounded-2xl shadow-xl border border-amber-900 w-full max-w-2xl mx-auto -mt-20 z-10 relative">
                  <p className="text-amber-950 leading-relaxed text-lg whitespace-pre-wrap font-bold text-center">
                      {gameData.story.intro_problem_1.text}
                  </p>
              </div>
              <button
                onClick={() => setStep('intro_problem_2')}
                className="mt-10 mx-auto px-10 py-4 bg-amber-900 hover:bg-amber-800 text-white rounded-2xl font-extrabold text-xl transition-all flex items-center gap-3 border-b-[6px] border-amber-950 active:border-b-0 active:translate-y-[6px]"
              >
                무슨 일인가요? <ArrowRight className="w-6 h-6" />
              </button>
            </div>
          )}

          {step === 'intro_problem_2' && (
            <div className="animate-fade-in flex flex-col items-start w-full mt-auto relative p-6 pb-12">
              <div className="h-80 shrink-0 ml-10 z-0 relative">
                  <img src="/images/programs/gene-flow-rpg/chef-sad.png" alt="요리사" className="h-full w-auto object-contain drop-shadow-xl" />
              </div>
              <div className="bg-white/95 p-8 rounded-2xl shadow-xl border border-amber-900 w-full max-w-2xl mx-auto -mt-20 z-10 relative">
                  <p className="text-amber-950 leading-relaxed text-lg whitespace-pre-wrap font-bold text-center">
                      {gameData.story.intro_problem_2.text}
                  </p>
              </div>
              <button
                onClick={() => setStep('intro_problem_3')}
                className="mt-10 mx-auto px-10 py-4 bg-amber-900 hover:bg-amber-800 text-white rounded-2xl font-extrabold text-xl transition-all flex items-center gap-3 border-b-[6px] border-amber-950 active:border-b-0 active:translate-y-[6px]"
              >
                그래서 어떻게 됐나요? <ArrowRight className="w-6 h-6" />
              </button>
            </div>
          )}

          {step === 'intro_problem_3' && (
            <div className="animate-fade-in flex flex-col items-start w-full mt-auto relative p-6 pb-12">
              <div className="h-80 shrink-0 ml-10 z-0 relative">
                  <img src="/images/programs/gene-flow-rpg/chef-sad.png" alt="요리사" className="h-full w-auto object-contain drop-shadow-xl" />
              </div>
              <div className="bg-white/95 p-8 rounded-2xl shadow-xl border border-amber-900 w-full max-w-2xl mx-auto -mt-20 z-10 relative">
                  <p className="text-amber-950 leading-relaxed text-lg whitespace-pre-wrap font-bold text-center">
                      {gameData.story.intro_problem_3.text}
                  </p>
              </div>
              <button
                onClick={() => setStep('story_warehouse_1')} 
                className="mt-10 mx-auto px-12 py-4 bg-[#E97F02] hover:bg-[#F28C18] text-white rounded-2xl font-black text-xl transition-all flex items-center gap-3 border-b-[6px] border-[#B86200] active:border-b-0 active:translate-y-[6px]"
              >
                제가 도와드릴게요! <ArrowRight className="w-7 h-7" />
              </button>
            </div>
          )}

          {step === 'story_warehouse_1' && (
            <div className="animate-fade-in flex flex-col items-start w-full mt-auto relative p-6 pb-12">
              <div className="h-80 shrink-0 ml-10 z-0 relative">
                  <img src="/images/programs/gene-flow-rpg/thinking.png" alt="고민" className="h-full w-auto object-contain drop-shadow-xl" />
              </div>
              <div className="bg-white/95 p-8 rounded-2xl shadow-xl border border-amber-900 w-full max-w-2xl mx-auto -mt-20 z-10 relative">
                  <p className="text-amber-950 leading-relaxed text-lg whitespace-pre-wrap font-bold text-center">
                      {gameData.story.story_warehouse_1.text}
                  </p>
              </div>
              <button
                onClick={() => setStep('story_warehouse_2')}
                className="mt-10 mx-auto px-10 py-4 bg-amber-900 hover:bg-amber-800 text-white rounded-2xl font-extrabold text-xl transition-all flex items-center gap-3 border-b-[6px] border-amber-950 active:border-b-0 active:translate-y-[6px]"
              >
                창고로 이동하기 <ArrowRight className="w-6 h-6" />
              </button>
            </div>
          )}

          {step === 'story_warehouse_2' && (
            <div className="w-full h-[500px] flex flex-col items-center justify-center relative overflow-hidden rounded-3xl bg-gray-800 shadow-inner shrink-0">
               <div className="absolute inset-0 z-0">
                  <img src="/images/programs/gene-flow-rpg/bg-room.png" alt="창고" className="w-full h-full object-cover opacity-90" />
               </div>
               <div className="absolute bottom-20 left-10 z-10" style={{ animation: 'runAway 1.8s linear forwards' }}>
                  <img src="/images/programs/gene-flow-rpg/thief.png" alt="도둑" className="h-40 w-auto object-contain drop-shadow-2xl" />
               </div>
               <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20" style={{ opacity: 0, animation: 'dropIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards', animationDelay: '0.8s' }}>
                 <button onClick={() => setStep('story_compare_1')} className="animate-bounce cursor-pointer group flex flex-col items-center">
                    <img src="/images/programs/gene-flow-rpg/paper.png" alt="쪽지" className="h-20 w-auto object-contain drop-shadow-2xl group-hover:scale-110 transition-transform" />
                    <div className="bg-white px-4 py-2 rounded-full text-sm font-extrabold text-amber-900 shadow-xl mt-4 border border-amber-200">클릭해서 확인하기!</div>
                 </button>
               </div>
               <div className="absolute top-10 z-30 bg-white/95 p-5 rounded-2xl shadow-xl border-2 border-red-500 max-w-lg animate-pulse">
                  <h3 className="text-red-600 font-black text-2xl mb-1">도둑이다!!!</h3>
                  <p className="text-gray-800 font-bold text-lg">{gameData.story.story_warehouse_2.text}</p>
               </div>
               <style jsx>{`
                  @keyframes runAway { 0% { transform: translateX(0); } 100% { transform: translateX(900px); opacity: 0; } }
                  @keyframes dropIn { 0% { opacity: 0; transform: translateY(-60px); } 100% { opacity: 1; transform: translateY(0); } }
               `}</style>
            </div>
          )}

          {(step === 'story_compare_1' || step === 'story_compare_2') && (
            <div className="w-full flex flex-col items-center justify-center relative p-4">
               <div className={`flex flex-row gap-6 w-full max-w-4xl justify-center items-stretch transition-all duration-500 ${step === 'story_compare_2' ? 'opacity-30 blur-[2px]' : 'opacity-100'}`}>
                  <div className="flex-1 bg-[#fdf6e3] p-8 rounded-2xl shadow-xl border-2 border-dashed border-gray-400 relative rotate-[-2deg]">
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2">
                          <img src="/images/programs/gene-flow-rpg/paper.png" className="h-16 w-auto bg-white rounded-full border border-gray-200 p-2 shadow-sm" />
                      </div>
                      <h3 className="text-center mt-5 font-bold text-gray-500 text-lg mb-4">도둑이 흘린 쪽지</h3>
                      <div className="font-mono text-3xl font-black text-center text-amber-900 tracking-widest leading-loose">AUGACG<br/>GUCAGA<br/>UAUUGA</div>
                  </div>
                  <div className="flex-1 bg-[#fff0f0] p-8 rounded-2xl shadow-xl border-2 border-amber-800 relative rotate-[2deg]">
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2">
                          <img src="/images/programs/gene-flow-rpg/book.png" className="h-16 w-auto bg-white rounded-full border border-amber-200 p-2 shadow-sm" />
                      </div>
                      <h3 className="text-center mt-5 font-bold text-amber-800 text-lg mb-4">사장님의 레시피북</h3>
                      <div className="font-mono text-3xl font-black text-center text-amber-700 tracking-widest leading-loose">TACTGC<br/>CAGTCT<br/>ATAACT</div>
                  </div>
               </div>
               {step === 'story_compare_1' && (
                  <div className="mt-12 z-10 bg-white p-6 rounded-2xl shadow-2xl border-t-4 border-amber-700 max-w-2xl text-center">
                      <p className="text-lg text-amber-900 font-bold mb-6 whitespace-pre-wrap">{gameData.story.story_compare_1.text}</p>
                      <button onClick={() => setStep('story_compare_2')} className="px-10 py-4 bg-amber-900 hover:bg-amber-800 text-white rounded-2xl font-extrabold text-xl transition-all border-b-[6px] border-amber-950 active:border-b-0 active:translate-y-[6px]">
                          어딘가 조금 다른 것 같아요
                      </button>
                  </div>
               )}
               {step === 'story_compare_2' && (
                  <div className="absolute inset-0 z-50 flex flex-col items-center justify-center animate-fade-in">
                      <div className="mb-6 h-48 shrink-0">
                          <img src="/images/programs/gene-flow-rpg/chef.png" className="h-full w-auto drop-shadow-2xl animate-bounce-slow" />
                      </div>
                      <div className="bg-white p-8 rounded-2xl shadow-2xl border border-amber-200 max-w-2xl text-center relative">
                          <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-white border-t border-l border-amber-200 rotate-45"></div>
                          <h3 className="text-2xl font-black text-amber-600 mb-4">사장님의 힌트!</h3>
                          <p className="text-amber-950 text-lg leading-relaxed whitespace-pre-wrap font-bold">{gameData.story.story_compare_2.text}</p>
                      </div>
                      <button onClick={() => setStep('activity1')} className="mt-10 px-12 py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-black text-xl shadow-xl transition-all flex items-center gap-3 border-b-[6px] border-red-800 active:border-b-0 active:translate-y-[6px]">
                          <BookOpen className="w-7 h-7" /> 레시피북 해석해보기!
                      </button>
                  </div>
               )}
            </div>
          )}

          {step === 'activity1' && <RecipeQuest dnaSequence={gameData.sequences.dna_original} onComplete={() => setStep('story_transition_1')} />}
          
          {step === 'story_transition_1' && (
            <div className="animate-fade-in flex flex-col items-start w-full mt-auto relative p-6 pb-12">
              <div className="h-80 shrink-0 ml-10 z-0 relative">
                  <img src="/images/programs/gene-flow-rpg/chef.png" className="h-full w-auto object-contain drop-shadow-xl" />
              </div>
              <div className="bg-white/95 p-8 rounded-2xl shadow-xl border border-amber-100 w-full max-w-2xl mx-auto -mt-20 z-10 relative">
                  <p className="text-amber-950 leading-relaxed text-xl font-bold text-center whitespace-pre-wrap">{gameData.story.story_transition_1.text}</p>
              </div>
              <button onClick={() => setStep('activity2')} className="mt-10 mx-auto px-10 py-4 bg-[#10B981] hover:bg-[#059669] text-white rounded-2xl font-extrabold text-xl transition-all flex items-center gap-3 border-b-[6px] border-[#047857] active:border-b-0 active:translate-y-[6px]">
                쪽지 확인하러 가기 <ArrowRight className="w-6 h-6" />
              </button>
            </div>
          )}

          {step === 'activity2' && <FindThiefQuest dnaSequence={gameData.sequences.dna_complementary} rnaSequence={gameData.sequences.rna_thief} onComplete={() => setStep('story_evidence_1')} />}
          
          {step === 'story_evidence_1' && (
            <div className="animate-fade-in flex flex-col items-start w-full mt-auto relative p-6 pb-12">
              <div className="h-80 shrink-0 ml-10 z-0 relative">
                  <img src="/images/programs/gene-flow-rpg/chef.png" className="h-full w-auto object-contain drop-shadow-xl" />
              </div>
              <div className="bg-white/95 p-8 rounded-2xl shadow-xl border border-amber-100 w-full max-w-2xl mx-auto -mt-20 z-10 relative">
                  <p className="text-amber-950 leading-relaxed text-xl font-bold text-center">{gameData.story.story_evidence_1.text}</p>
              </div>
              <button onClick={() => setStep('story_evidence_2')} className="mt-10 mx-auto px-10 py-4 bg-amber-900 hover:bg-amber-800 text-white rounded-2xl font-extrabold text-xl transition-all flex items-center gap-3 border-b-[6px] border-amber-950 active:border-b-0 active:translate-y-[6px]">
                왜죠? <ArrowRight className="w-6 h-6" />
              </button>
            </div>
          )}

          {step === 'story_evidence_2' && (
            <div className="animate-fade-in flex flex-col items-center w-full max-w-4xl mt-4 py-6">
              <div className="bg-white p-10 rounded-2xl shadow-xl border border-amber-900 w-full mb-8 relative">
                  <div className="flex flex-col gap-8">
                      <div className="flex items-center gap-6">
                          <div className="w-32 bg-amber-900 text-amber-100 font-bold py-3 rounded-xl text-center shrink-0">레시피(DNA)</div>
                          <div className="flex-1 text-3xl font-mono font-bold tracking-[0.25em] text-amber-900 whitespace-nowrap overflow-x-auto scrollbar-hide">
                              {"TACTGCCAGTCTATAACT".split('').map((char, i) => (<span key={i} className={char === 'A' ? "text-red-500 text-4xl underline" : ""}>{char}</span>))}
                          </div>
                      </div>
                      <div className="flex items-center gap-6">
                          <div className="w-32 bg-amber-100 text-amber-900 border border-amber-900 font-bold py-2 rounded-xl text-center shrink-0">DNA 반대 가닥</div>
                          <div className="flex-1 text-3xl font-mono font-bold tracking-[0.25em] text-amber-900 whitespace-nowrap overflow-x-auto scrollbar-hide">
                              {"ATGACGGTCAGATATTGA".split('').map((char, i) => (<span key={i} className={char === 'T' ? "text-blue-600 text-4xl underline" : ""}>{char}</span>))}
                          </div>
                      </div>
                      <div className="flex items-center gap-6">
                          <div className="w-32 bg-amber-400 text-amber-950 font-bold py-2 rounded-xl text-center shrink-0">도둑의 쪽지</div>
                          <div className="flex-1 text-3xl font-mono font-bold tracking-[0.25em] text-amber-900 whitespace-nowrap overflow-x-auto scrollbar-hide">
                              {"AUGACGGUCAGAUAUUGA".split('').map((char, i) => (<span key={i} className={char === 'U' ? "text-purple-600 text-4xl underline" : ""}>{char}</span>))}
                          </div>
                      </div>
                  </div>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-amber-900 w-full text-center mb-6 max-w-3xl">
                  <p className="text-amber-950 leading-relaxed text-xl font-bold  whitespace-pre-wrap">{gameData.story.story_evidence_2.text}</p>
              </div>
              <button onClick={() => setStep('story_evidence_3')} className="px-12 py-4 bg-[#10B981] hover:bg-[#059669] text-white rounded-2xl font-black text-xl shadow-lg transition-all border-b-[6px] border-[#047857] active:border-b-0 active:translate-y-[6px]">
                그럼 도둑의 쪽지가 증거가 맞네요!
              </button>
            </div>
          )}

          {step === 'story_evidence_3' && (
            <div className="animate-fade-in flex flex-col items-start w-full mt-auto relative p-6 pb-12">
              <div className="h-80 shrink-0 ml-10 z-0 relative">
                  <img src="/images/programs/gene-flow-rpg/chef.png" className="h-full w-auto object-contain drop-shadow-xl" />
              </div>
              <div className="bg-white/95 p-8 rounded-2xl shadow-xl border border-amber-900 w-full max-w-2xl mx-auto -mt-20 z-10 relative">
                  <p className="text-amber-950 leading-relaxed text-xl font-bold text-center whitespace-pre-wrap">{gameData.story.story_evidence_3.text}</p>
              </div>
              <button onClick={() => setStep('story_catch_1')} className="mt-10 mx-auto px-10 py-4 bg-amber-900 hover:bg-amber-800 text-white rounded-2xl font-extrabold text-xl transition-all flex items-center gap-3 border-b-[6px] border-amber-950 active:border-b-0 active:translate-y-[6px]">
                 창고 밖으로 기계를 찾아 가기 <ArrowRight className="w-6 h-6" />
              </button>
            </div>
          )}

          {step === 'story_catch_1' && (
            <div className="w-full h-[500px] relative overflow-hidden rounded-3xl bg-amber-50 shadow-inner shrink-0 mt-4">
               <img src="/images/programs/gene-flow-rpg/bg-bakery.png" className="absolute inset-0 w-full h-full object-cover opacity-90 z-0" />
               <div className="absolute top-[25%] left-[15%] h-32 w-auto z-10 shrink-0">
                  <img src="/images/programs/gene-flow-rpg/oven.png" alt="오븐 기계" className="h-full w-auto object-contain drop-shadow-2xl" />
               </div>
               <button 
                  onClick={() => setStep('story_catch_2')} 
                  className="absolute top-[35%] right-[20%] z-20 cursor-pointer transition-transform hover:scale-110 active:scale-95 group flex flex-col items-center gap-4 shrink-0"
               >
                  <div className="bg-red-600 text-white font-black text-xl px-5 py-4 rounded-full animate-bounce shadow-xl border-4 border-white whitespace-pre-wrap leading-tight">
                      {gameData.story.story_catch_1.text}
                  </div>
                  <img src="/images/programs/gene-flow-rpg/thief.png" alt="도둑" className="h-36 w-auto object-contain drop-shadow-2xl" />
               </button>
            </div>
          )}

          {step === 'story_catch_2' && (
             <div className="animate-fade-in flex flex-col items-center w-full h-full justify-center py-10">
                <div className="flex items-end justify-center gap-10 mb-8 h-56 w-full shrink-0">
                    <img src="/images/programs/gene-flow-rpg/chef-happy.png" className="h-full w-auto object-contain animate-bounce" />
                    <img src="/images/programs/gene-flow-rpg/police.png" className="h-full w-auto object-contain drop-shadow-xl" />
                </div>
                <div className="bg-white p-8 rounded-3xl shadow-2xl border border-green-500 w-full max-w-2xl text-center">
                    <h3 className="text-green-600 font-black text-3xl mb-4">검거 성공!</h3>
                    <p className="text-gray-900 leading-relaxed text-xl font-bold whitespace-pre-wrap">{gameData.story.story_catch_2.text}</p>
                </div>
                <button onClick={() => setStep('story_how_to_bake')} className="mt-10 px-12 py-4 bg-[#10B981] hover:bg-[#059669] text-white rounded-2xl font-black text-xl shadow-lg transition-all border-b-[6px] border-[#047857] active:border-b-0 active:translate-y-[6px]">
                  쿠키 만드는 법 배우기
                </button>
             </div>
          )}

          {step === 'story_how_to_bake' && (
            <div className="animate-fade-in flex flex-col items-center w-full h-full justify-center p-4 py-10">
               <div className="flex flex-row items-center justify-center gap-10 w-full max-w-5xl mb-2">
                  <div className="bg-[#fdf6e3] p-6 rounded-2xl shadow-2xl border border-gray-400 relative -rotate-2 max-w-xs shrink-0">
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-red-500 shadow-md border-2 border-red-700"></div>
                      <h3 className="text-center font-bold text-gray-600 text-base mb-3">도둑의 쪽지</h3>
                      <div className="font-mono text-lg font-black text-amber-950 tracking-widest leading-[1.5] text-center">
                          <div className="flex justify-center items-center gap-1">
                              <span>AUG</span><span className="text-red-500 mx-1 text-3xl font-light">/</span><span>ACG</span><span className="text-red-500 mx-1 text-3xl font-light">/</span>
                          </div>
                          <div className="flex justify-center items-center gap-1">
                              <span>GUC</span><span className="text-red-500 mx-1 text-3xl font-light">/</span><span>AGA</span><span className="text-red-500 mx-1 text-3xl font-light">/</span>
                          </div>
                          <div className="flex justify-center items-center gap-1">
                              <span>UAU</span><span className="text-red-500 mx-1 text-3xl font-light">/</span><span>UGA</span>
                          </div>
                      </div>
                  </div>
                  <ArrowRight className="w-16 h-16 text-amber-900 animate-pulse shrink-0" />
                  <div className="flex flex-col items-center h-64 shrink-0 mt-7">
                      <img src="/images/programs/gene-flow-rpg/oven.png" className="h-40 w-auto object-contain drop-shadow-2xl" />
                      <div className="mt-5 bg-amber-950 text-amber-100 px-6 py-2 rounded-full text-base font-extrabold shadow-xl">
                          쿠키 만드는 기계
                      </div>
                  </div>
               </div>
               <div className="bg-white p-5 rounded-3xl shadow-xl border border-amber-900 w-full max-w-3xl text-center relative">
                   <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-white border-t border-l border-amber-900 rotate-45"></div>
                   <h3 className="text-amber-800 font-black text-xl mb-4">사장님의 팁!</h3>
                   <p className="text-amber-950 leading-relaxed text-lg font-bold whitespace-pre-wrap">
                       {gameData.story.story_how_to_bake.text}
                   </p>
               </div>
               <button 
                  onClick={() => setStep('activity3')} 
                  className="mt-8 px-12 py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-black text-xl shadow-lg transition-all border-b-[6px] border-red-800 active:border-b-0 active:translate-y-[6px]"
               >
                   실전! 쿠키 만들기 시작
               </button>
            </div>
          )}

          {step === 'activity3' && <BakingQuest rnaSequence={gameData.sequences.rna_thief} codonTable={gameData.codon_table} onComplete={() => setStep('conclusion')} />}
          {step === 'conclusion' && <GameConclusion onRestart={() => setStep('intro_welcome')} />}

        </main>
      </div>
    </div>
    </div>
  );
}
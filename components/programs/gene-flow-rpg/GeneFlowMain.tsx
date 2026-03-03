"use client";

import React, { useState } from 'react';
import { BookOpen, Play, ArrowRight, Star, RefreshCcw } from 'lucide-react'; 

import RecipeQuest from './RecipeQuest'; 
import FindThiefQuest from './FindThiefQuest';
import BakingQuest from './BakingQuest';
import GameConclusion from './GameConclusion';

// 데이터 정의
const GAME_DATA = {
  title: "세포 내 정보의 흐름 RPG",
  story: {
    intro_welcome: {
      title: "쿠키 나라에 오신 것을 환영합니다!",
      text: "이곳은 세포가 단백질을 만드는 과정과 \n똑같은 방법으로 쿠키를 만드는 신비한 곳입니다.\n\n오늘 여러분은 이곳의 일일 조수가 되어,\n최고의 쿠키(단백질)가 어떻게 만들어지는지\n직접 경험하고 배워볼 거예요!"
    },
    // 1) 첫 대사 (상황 묘사 - 그대로 유지)
    intro_problem_1: {
      title: "곤경에 빠진 사장님",
      text: "그런데 가게 분위기가 심상치 않습니다.\n사장님이 울고 계시네요."
    },
    // 2) 두 번째 대사 (새로 변경됨: 맛이 비슷한 쿠키 이야기)
    intro_problem_2: {
      title: "사장님의 고민",
      text: "\"최근 제 쿠키와 비슷한 맛의 쿠키가 많이 나오고 있어요.\n제 쿠키는 재료 넣는 순서가 중요해서 따라하기 어려운데 말이죠..\""
    },
    // 3) 세 번째 대사 (새로 추가됨: 레시피 도난 & 도움 요청)
    intro_problem_3: {
      title: "사건의 전말",
      text: "\"쿠키 재료를 정리해서 암호로 바꾸어 만든 레시피 책을 창고에 놓았는데,\n 누가 일부를 빼돌려 나간 모양이에요.\n\n 좀 도와줄 수 있나요..?\""
    },
    // 1) 고민하는 단계
    story_warehouse_1: {
      text: "\"이제 어떻게 증거를 찾아내죠?\n우선 사장님의 레시피 책 보관 창고를 살펴봅시다.\""
    },
    // 2) 창고에서 도둑 발견
    story_warehouse_2: {
      text: "\"저기 도둑이다!!!\n어? 도망가면서 무언가 떨어뜨렸어요.\""
    },
    // 3) 쪽지와 레시피 비교
    story_compare_1: {
      text: "\"레시피를 옮겨적은 것 같은데...\n사장님의 레시피 책과 비교해봅시다.\""
    },
    // 4) 사장님의 힌트 (DNA 설명)
    story_compare_2: {
      text: "\"앗, 도움이 될 것 같아 말하자면 제 레시피 책은 DNA 염기 서열을 참고로 만들었어요.\n레시피를 반대쪽 DNA 가닥의 염기 배치로 바꾸어서\n비교해보는 것도 좋을 것 같아요.\""
    },
    // 1) 사장님 등장 & 설명
    story_evidence_1: {
      text: "\"잘 해석했군요. 이 쪽지는 충분히 증거가 될 수 있어요.\""
    },
    // 2) 3단 비교 설명 (핵심 증거)
    story_evidence_2: {
      text: "\"사실 쿠키 재료를 순서대로 넣어 쿠키를 만들어주는 기계는 T를 이해하지 못해서 앞에 나온 것처럼 U로 바꾸어 써서 넣는 거에요.\""
    },
    // 3) 사장님 출동 요청
    story_evidence_3: {
       text: "\"그럼요. 그럼 이제 도둑이 있을만한 쿠키 만들어주는 기계가 있는 곳으로 가볼까요? 기계는 지금 우리가 있는 레시피 책 보관 창고 바깥에 있어요.\""
    },
    // 4) 도둑 발견 (배경: bakery.png, 기계: bake.png, 도둑: thief.png)
    story_catch_1: {
       text: "도둑 발견!!!" 
    },
    // 5) 검거 성공 (배경: bakery.png, 잡힘: catched.png)
    story_catch_2: {
       text: "\"고마워요. 덕분에 도둑을 잡았어요.\n상으로 쿠키 기계에 재료 넣는 순서를 알아내는 방법을 알려줄게요.\""
    },
    // 6) 쿠키 만드는 법 설명 (튜토리얼)
    story_how_to_bake: {
       text: "쿠키를 만들려면 이 쿠키 만드는 기계에 재료를 순서대로 넣어야해요.\n\n재료 하나는 도둑이 옮겨적은 쪽지의 알파벳을 세개씩 떼어내어\n이제 줄 표 안의 알파벳 조합을 보고 찾으면 됩니다.\n\n연습삼아 바로 하나 만들어보세요."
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
  'activity1' | 'activity2' |
  'story_evidence_1' | 'story_evidence_2' | 'story_evidence_3' | 'story_catch_1' | 'story_catch_2' |
  'story_how_to_bake' |
  'activity3' | 'conclusion'>('intro_welcome');
  const gameData = GAME_DATA; 

  return (
    <div className="w-full max-w-4xl mx-auto font-sans rounded-xl shadow-2xl border-[6px] border-amber-800 bg-[#FFF8E7] min-h-[750px] flex flex-col relative overflow-hidden mt-20">
      
      {/* 배경 이미지 */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img 
          src="/images/programs/gene-flow-rpg/background.png" 
          alt="배경" 
          className="w-full h-full object-cover opacity-30" 
          onError={(e) => (e.currentTarget.style.display = 'none')} 
        />
      </div>

      {/* 상단 제목 바 */}
      <header className="relative z-10 flex items-center justify-between border-b-4 border-amber-800 p-4 bg-amber-100">
        <h1 className="text-2xl font-extrabold text-amber-900 flex items-center gap-2 drop-shadow-sm">
          <BookOpen className="w-8 h-8 text-amber-800" />
          {gameData.title}
        </h1>
        <div className="px-4 py-1.5 bg-amber-800 text-amber-100 rounded-full text-sm font-bold shadow-inner">
          {step === 'conclusion' ? '학습 정리' : step.startsWith('intro') ? '프롤로그' : '미션 진행 중'}
        </div>
      </header>

      {/* 메인 콘텐츠 영역 */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center space-y-6 p-8">
        
        {/* [장면 1] 세계관 설명 */}
        {step === 'intro_welcome' && (
          <div className="animate-fade-in flex flex-col items-center w-full max-w-2xl">
             <div className="mb-6 p-4 bg-amber-200 rounded-full shadow-lg relative">
                <img 
                    src="/images/programs/gene-flow-rpg/cookie.png" 
                    alt="쿠키"
                    className="w-24 h-24 object-contain"
                    onError={(e) => (e.currentTarget.style.display = 'none')}
                />
                <Star className="w-16 h-16 text-amber-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0" />
             </div>

             <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-amber-800/30 w-full text-center">
                <h2 className="text-2xl font-bold text-amber-900 mb-4 pb-2 border-b border-amber-200 inline-block">
                    {gameData.story.intro_welcome.title}
                </h2>
                <p className="text-amber-900/80 leading-relaxed text-lg whitespace-pre-wrap">
                    {gameData.story.intro_welcome.text}
                </p>
            </div>

            <button
              onClick={() => setStep('intro_problem_1')}
              className="mt-10 px-8 py-3 bg-amber-700 hover:bg-amber-800 text-amber-50 rounded-2xl font-bold text-lg shadow-xl transition-all flex items-center gap-2 hover:translate-x-1"
            >
              사장님 만나러 가기 <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* [장면 2] 사장님 등장 */}
        {/* [장면 2-1] 상황 묘사 (사장님 울고 있음) */}
        {step === 'intro_problem_1' && (
          <div className="animate-fade-in flex flex-col items-center w-full max-w-2xl">
            <div className="relative w-56 h-56 mb-8">
                <img src="/images/programs/gene-flow-rpg/chef.png" alt="요리사" className="w-full h-full object-contain drop-shadow-lg" />
                <img src="/images/programs/gene-flow-rpg/sad.png" alt="눈물" className="absolute top-29 right-22 w-18 h-12" />
            </div>
            
            <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-amber-800/30 w-full text-left relative">
                {/* 제목(h2) 태그 삭제됨 */}
                <p className="text-amber-900/80 leading-relaxed text-lg whitespace-pre-wrap font-medium">
                    {gameData.story.intro_problem_1.text}
                </p>
            </div>

            {/* 다음 대사로 넘어가는 버튼 */}
            <button
              onClick={() => setStep('intro_problem_2')}
              className="mt-10 px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold text-lg shadow-xl transition-all flex items-center gap-2"
            >
              무슨 일인가요? <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* [장면 2-2] 사장님 대사 1 (비슷한 쿠키가 나옴) */}
        {step === 'intro_problem_2' && (
          <div className="animate-fade-in flex flex-col items-center w-full max-w-2xl">
            <div className="relative w-56 h-56 mb-8">
                <img src="/images/programs/gene-flow-rpg/chef.png" alt="요리사" className="w-full h-full object-contain drop-shadow-lg" />
                <img src="/images/programs/gene-flow-rpg/sad.png" alt="눈물" className="absolute top-29 right-22 w-18 h-12" />
            </div>
            
            <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-amber-800/30 w-full text-left relative">
                {/* 말풍선 꼬리 */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-white border-t-2 border-l-2 border-amber-800/30 rotate-45"></div>
                
                <p className="text-amber-900/80 leading-relaxed text-lg whitespace-pre-wrap font-medium">
                    {gameData.story.intro_problem_2.text}
                </p>
            </div>

            {/* 다음 대사로 넘어가는 버튼 */}
            <button
              onClick={() => setStep('intro_problem_3')}
              className="mt-10 px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold text-lg shadow-xl transition-all flex items-center gap-2"
            >
              그래서 어떻게 됐나요? <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* [장면 2-3] 사장님 대사 2 (레시피 도난 & 도움 요청) */}
        {step === 'intro_problem_3' && (
          <div className="animate-fade-in flex flex-col items-center w-full max-w-2xl">
            <div className="relative w-56 h-56 mb-8">
                <img src="/images/programs/gene-flow-rpg/chef.png" alt="요리사" className="w-full h-full object-contain drop-shadow-lg" />
                <img src="/images/programs/gene-flow-rpg/sad.png" alt="눈물" className="absolute top-29 right-22 w-18 h-12" />
            </div>
            
            <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-amber-800/30 w-full text-left relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-white border-t-2 border-l-2 border-amber-800/30 rotate-45"></div>
                
                <p className="text-amber-900/80 leading-relaxed text-lg whitespace-pre-wrap font-medium">
                    {gameData.story.intro_problem_3.text}
                </p>
            </div>

            {/* 게임 시작 버튼 */}
            <button
              onClick={() => setStep('story_warehouse_1')} 
              className="mt-10 px-10 py-4 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold text-xl shadow-xl transition-all flex items-center gap-3"
            >
              제가 도와드릴게요! <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        )}

        {/* ---------------------------------------------------------------
            1) 고민하는 장면 (thinking.png)
           --------------------------------------------------------------- */}
        {step === 'story_warehouse_1' && (
          <div className="animate-fade-in flex flex-col items-center w-full max-w-2xl">
            <div className="relative w-56 h-56 mb-8">
                {/* 고민하는 사람 이미지 */}
                <img src="/images/programs/gene-flow-rpg/thinking.png" alt="고민" className="w-full h-full object-contain drop-shadow-lg" />
            </div>
            
            <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-amber-800/30 w-full text-left relative">
                <p className="text-amber-900/80 leading-relaxed text-lg whitespace-pre-wrap font-medium">
                    {gameData.story.story_warehouse_1.text}
                </p>
            </div>

            <button
              onClick={() => setStep('story_warehouse_2')}
              className="mt-10 px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold text-lg shadow-xl transition-all flex items-center gap-2"
            >
              창고로 이동하기 <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* ---------------------------------------------------------------
            2) 창고 애니메이션 (쪽지 숨김 처리 + 툭 떨어지는 효과)
           --------------------------------------------------------------- */}
        {step === 'story_warehouse_2' && (
          <div className="w-full h-[480px] flex flex-col items-center justify-center relative overflow-hidden rounded-xl bg-gray-800">
             
             {/* 배경: 창고 */}
             <div className="absolute inset-0 z-0">
                <img 
                  src="/images/programs/gene-flow-rpg/container.png" 
                  alt="창고" 
                  className="w-full h-full object-cover opacity-80" 
                />
             </div>

             {/* 도둑 애니메이션 */}
             <div 
               className="absolute bottom-20 left-10 z-10"
               style={{ animation: 'runAway 1.5s linear forwards' }} 
             >
                <img src="/images/programs/gene-flow-rpg/thief.png" alt="도둑" className="w-40 h-40 object-contain" />
             </div>

             {/* 쪽지 (처음엔 안 보이다가 0.7초 뒤에 툭 떨어짐) */}
             <div
               className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20"
               style={{ 
                 opacity: 0, // 기본 상태: 안 보임
                 animation: 'dropIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards', // 툭 떨어지는 애니메이션
                 animationDelay: '0.7s' // 0.7초 딜레이
               }}
             >
               <button
                 onClick={() => setStep('story_compare_1')}
                 className="animate-bounce cursor-pointer group flex flex-col items-center"
               >
                  <img src="/images/programs/gene-flow-rpg/paper.png" alt="쪽지" className="w-20 h-20 object-contain drop-shadow-xl group-hover:scale-110 transition-transform" />
                  
                  <div className="bg-white/90 px-3 py-1 rounded-full text-sm font-bold text-amber-800 shadow-md mt-2 whitespace-nowrap">
                      클릭해서 확인하기!
                  </div>
               </button>
             </div>

             {/* 대사창 */}
             <div className="absolute top-10 z-30 bg-white/90 p-4 rounded-xl shadow-lg border-2 border-red-500 max-w-lg animate-pulse">
                <h3 className="text-red-600 font-black text-xl mb-1">🚨 도둑이다!!!</h3>
                <p className="text-gray-800">{gameData.story.story_warehouse_2.text}</p>
             </div>

             <style jsx>{`
                @keyframes runAway {
                    0% { transform: translateX(0) scaleX(1); opacity: 1; }
                    80% { opacity: 1; }
                    100% { transform: translateX(800px) scaleX(1); opacity: 0; }
                }
                @keyframes dropIn {
                    0% { opacity: 0; transform: translateY(-50px) rotate(-10deg); }
                    100% { opacity: 1; transform: translateY(0) rotate(0deg); }
                }
             `}</style>
          </div>
        )}

        {/* ---------------------------------------------------------------
            3) & 4) 비교 화면 + 사장님 힌트 오버레이
           --------------------------------------------------------------- */}
        {(step === 'story_compare_1' || step === 'story_compare_2') && (
          <div className="w-full h-full flex flex-col items-center justify-center relative p-4">
             
             {/* --- 비교 화면 (3번 내용) --- */}
             <div className={`
                flex flex-row gap-4 w-full max-w-4xl justify-center items-stretch transition-all duration-500
                ${step === 'story_compare_2' ? 'opacity-30 blur-[2px]' : 'opacity-100'} 
             `}>
                {/* 왼쪽: 도둑의 쪽지 */}
                <div className="flex-1 bg-[#fdf6e3] p-6 rounded-lg shadow-md border-2 border-dashed border-gray-400 relative rotate-[-2deg]">
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                        <img src="/images/programs/gene-flow-rpg/thief.png" className="w-16 h-16 bg-white rounded-full border-2 border-gray-300 p-1" />
                    </div>
                    {/* 이미지(paper.png)를 배경으로 깔거나 텍스트로 표현 */}
                    <h3 className="text-center mt-8 font-bold text-gray-600 mb-4">도둑이 흘린 쪽지</h3>
                    <div className="font-mono text-2xl font-black text-center text-amber-900 tracking-widest leading-loose">
                        AUGACG<br/>GUCAGA<br/>UAUUGA
                    </div>
                </div>

                {/* 오른쪽: 사장님 레시피북 */}
                <div className="flex-1 bg-[#fff0f0] p-6 rounded-lg shadow-md border-4 border-amber-900 relative rotate-[2deg]">
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                        <img src="/images/programs/gene-flow-rpg/chef.png" className="w-16 h-16 bg-white rounded-full border-2 border-amber-500 p-1" />
                    </div>
                    <h3 className="text-center mt-8 font-bold text-amber-800 mb-4">사장님의 레시피북</h3>
                    <div className="font-mono text-2xl font-black text-center text-amber-700 tracking-widest leading-loose">
                        TACTGC<br/>CAGTCT<br/>ATAACT
                    </div>
                </div>
             </div>
             
             {/* 3번 단계 버튼 */}
             {step === 'story_compare_1' && (
                <div className="mt-8 z-10 bg-white p-4 rounded-xl shadow-xl border-t-4 border-amber-600 max-w-2xl text-center">
                    <p className="text-lg text-gray-700 mb-4">{gameData.story.story_compare_1.text}</p>
                    <button
                        onClick={() => setStep('story_compare_2')}
                        className="px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-lg shadow-md"
                    >
                        어딘가 조금 다른 것 같아요 🤔
                    </button>
                </div>
             )}

             {/* --- 4) 사장님 힌트 오버레이 --- */}
             {step === 'story_compare_2' && (
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-center animate-fade-in">
                    {/* 사장님 등장 */}
                    <div className="relative mb-6">
                        <img src="/images/programs/gene-flow-rpg/chef.png" className="w-48 h-48 drop-shadow-2xl animate-bounce-slow" />
                        <span className="absolute -top-4 -right-4 text-4xl animate-pulse">💡</span>
                    </div>

                    {/* 대사창 */}
                    <div className="bg-white p-8 rounded-2xl shadow-2xl border-4 border-amber-500 max-w-2xl text-center relative">
                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-white border-t-4 border-l-4 border-amber-500 rotate-45"></div>
                        <h3 className="text-xl font-black text-amber-600 mb-3">사장님의 힌트!</h3>
                        <p className="text-amber-900 text-lg leading-relaxed whitespace-pre-wrap font-medium">
                            {gameData.story.story_compare_2.text}
                        </p>
                    </div>

                    {/* 활동 1 시작 버튼 */}
                    <button
                        onClick={() => setStep('activity1')}
                        className="mt-8 px-10 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold text-xl shadow-2xl border-b-4 border-red-800 active:border-b-0 active:translate-y-1 flex items-center gap-2 transform hover:scale-105 transition-all"
                    >
                        <BookOpen className="w-6 h-6" />
                        레시피북 해석해보기!
                    </button>
                </div>
             )}
          </div>
        )}

        {/* [활동 1] DNA 암호 해독 */}
        {step === 'activity1' && (
          <RecipeQuest 
            dnaSequence={gameData.sequences.dna_original}
            onComplete={() => setStep('activity2')}
          />
        )}

        {/* [활동 2] 범인의 흔적 찾기 */}
        {step === 'activity2' && (
          <FindThiefQuest 
            dnaSequence={gameData.sequences.dna_complementary}
            rnaSequence={gameData.sequences.rna_thief}
            onComplete={() => setStep('story_evidence_1')}
          />
        )}

        {/* ---------------------------------------------------------------
            1) 증거 확인: 사장님 등장
           --------------------------------------------------------------- */}
        {step === 'story_evidence_1' && (
          <div className="animate-fade-in flex flex-col items-center w-full max-w-2xl">
            <div className="relative mb-8">
                <img src="/images/programs/gene-flow-rpg/chef.png" className="w-56 h-56 object-contain drop-shadow-lg" />
            </div>
            <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-amber-800/30 w-full text-left relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-white border-t-2 border-l-2 border-amber-800/30 rotate-45"></div>
                <p className="text-amber-900/80 leading-relaxed text-lg font-medium">{gameData.story.story_evidence_1.text}</p>
            </div>
            <button onClick={() => setStep('story_evidence_2')} className="mt-10 px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold text-lg shadow-xl">
              왜죠? <ArrowRight className="w-5 h-5 ml-2 inline" />
            </button>
          </div>
        )}

        {/* ---------------------------------------------------------------
            2) 증거 확인: 3단 비교 (사진과 똑같은 디자인)
           --------------------------------------------------------------- */}
        {step === 'story_evidence_2' && (
          <div className="animate-fade-in flex flex-col items-center w-full max-w-4xl">
            
            {/* 증거 분석표 컨테이너 */}
            <div className="bg-white p-8 rounded-2xl shadow-2xl border-4 border-amber-800/20 w-full mb-8 relative overflow-hidden">
                {/* 배경 장식 (종이 느낌) */}
                <div className="absolute top-0 left-0 w-full h-4 bg-amber-800/10"></div>
                <div className="absolute top-0 left-8 w-4 h-8 bg-yellow-400 rounded-b shadow-md z-10"></div> {/* 핀 장식 */}
                <div className="absolute top-0 right-8 w-4 h-8 bg-yellow-400 rounded-b shadow-md z-10"></div>

                <div className="flex flex-col gap-6 mt-4">
                    
                    {/* 1열: 원본 레시피 (A를 빨간색으로 강조) */}
                    <div className="flex items-center gap-4">
                        <div className="w-24 bg-amber-400 text-amber-900 font-bold py-2 px-1 rounded-lg text-center shadow-md text-sm shrink-0">
                            레시피
                        </div>
                        <div className="flex-1 text-2xl font-mono font-bold tracking-[0.2em] text-amber-900 whitespace-nowrap overflow-x-auto scrollbar-hide">
                            {"TACTGCCAGTCTATAACT".split('').map((char, i) => (
                                <span key={i} className={char === 'A' ? "text-red-600 text-3xl drop-shadow-sm" : ""}>
                                    {char}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* 2열: 해석한 DNA 반대 가닥 (T를 파란색으로 강조) */}
                    <div className="flex items-center gap-4">
                        <div className="w-24 bg-amber-400 text-amber-900 font-bold py-2 px-1 rounded-lg text-center shadow-md text-sm shrink-0 leading-tight">
                            DNA<br/>반대 가닥
                        </div>
                        <div className="flex-1 text-2xl font-mono font-bold tracking-[0.2em] text-[#5D4037] whitespace-nowrap overflow-x-auto scrollbar-hide">
                            {"ATGACGGTCAGATATTGA".split('').map((char, i) => (
                                <span key={i} className={char === 'T' ? "text-blue-600 text-3xl drop-shadow-sm" : ""}>
                                    {char}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* 화살표 (중간) */}
                    <div className="flex justify-center -my-2 relative left-8">
                         <div className="text-amber-500 animate-bounce">
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 5v14M19 12l-7 7-7-7"/>
                            </svg>
                         </div>
                    </div>

                    {/* 3열: 도둑의 쪽지 (U를 보라색으로 강조) */}
                    <div className="flex items-center gap-4">
                        <div className="w-24 bg-amber-400 text-amber-900 font-bold py-2 px-1 rounded-lg text-center shadow-md text-sm shrink-0 leading-tight">
                            도둑의<br/>쪽지
                        </div>
                        <div className="flex-1 text-2xl font-mono font-bold tracking-[0.2em] text-[#5D4037] whitespace-nowrap overflow-x-auto scrollbar-hide">
                            {"AUGACGGUCAGAUAUUGA".split('').map((char, i) => (
                                <span key={i} className={char === 'U' ? "text-purple-600 text-3xl drop-shadow-sm" : ""}>
                                    {char}
                                </span>
                            ))}
                        </div>
                    </div>

                </div>
            </div>
            
            {/* 사장님 설명 */}
            <div className="bg-white p-6 rounded-xl shadow-lg border-2 border-amber-800/30 w-full text-center mb-6 max-w-2xl">
                <p className="text-amber-900 leading-relaxed text-lg font-medium">
                    {gameData.story.story_evidence_2.text}
                </p>
            </div>

            <button onClick={() => setStep('story_evidence_3')} className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold text-lg shadow-xl animate-bounce-slow">
              그럼 도둑이 우리 사장님의 레시피를<br/>훔쳐간 것이 맞네요!
            </button>
          </div>
        )}

        {/* ---------------------------------------------------------------
            3) 사장님: 기계가 있는 곳으로 가자
           --------------------------------------------------------------- */}
        {step === 'story_evidence_3' && (
           <div className="animate-fade-in flex flex-col items-center w-full max-w-2xl">
            <div className="relative mb-8">
                <img src="/images/programs/gene-flow-rpg/chef.png" className="w-56 h-56 object-contain drop-shadow-lg" />
            </div>
            <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-amber-800/30 w-full text-left relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-white border-t-2 border-l-2 border-amber-800/30 rotate-45"></div>
                <p className="text-amber-900/80 leading-relaxed text-lg font-medium">{gameData.story.story_evidence_3.text}</p>
            </div>
            <button onClick={() => setStep('story_catch_1')} className="mt-10 px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold text-lg shadow-xl">
               레시피 책 보관 창고 밖으로 나가기 <ArrowRight className="w-5 h-5 ml-2 inline" />
            </button>
          </div>
        )}

        {/* ---------------------------------------------------------------
            4) 도둑 발견 (배경: bakery.png, 기계, 도둑)
           --------------------------------------------------------------- */}
        {step === 'story_catch_1' && (
          <div className="w-full h-[480px] relative overflow-hidden rounded-xl bg-amber-100">
             {/* 배경: 빵집 */}
             <img src="/images/programs/gene-flow-rpg/bakery.png" className="absolute inset-0 w-full h-full object-cover opacity-90" />
             
             {/* 기계 (왼쪽) */}
             <img src="/images/programs/gene-flow-rpg/bake.png" className="absolute bottom-10 left-10 w-48 h-48 object-contain drop-shadow-xl" />

             {/* 도둑 (중간) - 클릭 가능 */}
             <button 
                onClick={() => setStep('story_catch_2')}
                className="absolute bottom-10 left-1/2 -translate-x-1/2 cursor-pointer transition-transform hover:scale-110 active:scale-95 group"
             >
                <img src="/images/programs/gene-flow-rpg/thief.png" className="w-40 h-40 object-contain drop-shadow-2xl" />
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-red-600 text-white font-black px-4 py-2 rounded-full whitespace-nowrap animate-bounce shadow-lg border-2 border-white">
                    🚨 도둑 발견!!! (클릭!)
                </div>
             </button>
          </div>
        )}

        {/* ---------------------------------------------------------------
            5) 검거 완료 (사장님 + 잡힌 도둑)
           --------------------------------------------------------------- */}
        {step === 'story_catch_2' && (
           <div className="animate-fade-in flex flex-col items-center w-full h-full justify-center">
              <div className="flex items-end gap-8 mb-8">
                  {/* 기쁜 사장님 */}
                  <div className="relative">
                      <img src="/images/programs/gene-flow-rpg/chef.png" className="w-48 h-48 object-contain" />
                      <img src="/images/programs/gene-flow-rpg/happy.png" className="absolute top-0 right-0 w-12 h-12 animate-bounce" />
                  </div>
                  {/* 잡힌 도둑 */}
                  <img src="/images/programs/gene-flow-rpg/catched.png" className="w-48 h-48 object-contain drop-shadow-xl" />
              </div>

              <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-green-500 w-full max-w-2xl text-center relative">
                  <h3 className="text-green-700 font-black text-2xl mb-4">검거 성공!</h3>
                  <p className="text-gray-800 leading-relaxed text-lg whitespace-pre-wrap font-medium">
                      {gameData.story.story_catch_2.text}
                  </p>
              </div>

              <button 
                onClick={() => setStep('story_how_to_bake')} // 여기를 activity3 -> story_how_to_bake 로 변경!
                className="mt-8 px-10 py-4 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold text-xl shadow-xl flex items-center gap-2 transform hover:scale-105 transition-all"
              >
                 <Play className="w-6 h-6 fill-current" />
                 쿠키 만드는 법 배우기
              </button>
           </div>
        )}

        {/* ---------------------------------------------------------------
            6) 쿠키 만드는 법 설명 (3개씩 끊어 읽기)
           --------------------------------------------------------------- */}
        {step === 'story_how_to_bake' && (
          <div className="animate-fade-in flex flex-col items-center w-full h-full justify-center p-4">
             
             {/* 상단: 기계와 쪽지 배치 */}
             <div className="flex flex-row items-center justify-center gap-10 w-full max-w-5xl mb-8">
                
                {/* 왼쪽: 쿠키 기계 */}
                <div className="flex flex-col items-center animate-bounce-slow">
                    <img src="/images/programs/gene-flow-rpg/bake.png" className="w-64 h-64 object-contain drop-shadow-2xl" />
                    <div className="mt-4 bg-gray-800 text-white px-4 py-1 rounded-full text-sm font-bold shadow-md">
                        쿠키 만드는 기계
                    </div>
                </div>

                {/* 화살표 */}
                <ArrowRight className="w-12 h-12 text-amber-600 animate-pulse" />

                {/* 오른쪽: 도둑의 쪽지 (3개씩 끊어짐) */}
                <div className="bg-[#fdf6e3] p-8 rounded-lg shadow-xl border-2 border-dashed border-gray-400 relative rotate-2 max-w-md">
                    {/* 상단 핀 */}
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-red-500 shadow-md border-2 border-red-700"></div>
                    
                    <h3 className="text-center font-bold text-gray-500 mb-1 flex items-center justify-center gap-2">
                        <img src="/images/programs/gene-flow-rpg/thief.png" className="w-8 h-8 rounded-full border border-gray-300"/>
                        도둑의 쪽지
                    </h3>

                    {/* 코돈 3개씩 끊어 보여주기 (슬래시 포함) */}
                    <div className="font-mono text-3xl font-black text-[#5D4037] tracking-widest leading-[1.5] text-center">
                        <div className="flex justify-center items-center gap-1">
                            <span>AUG</span><span className="text-red-500 mx-1 text-5xl font-light">/</span><span>ACG</span><span className="text-red-500 mx-1 text-5xl font-light">/</span>
                        </div>
                        <div className="flex justify-center items-center gap-1">
                            <span>GUC</span><span className="text-red-500 mx-1 text-5xl font-light">/</span><span>AGA</span><span className="text-red-500 mx-1 text-5xl font-light">/</span>
                        </div>
                        <div className="flex justify-center items-center gap-1">
                            <span>UAU</span><span className="text-red-500 mx-1 text-5xl font-light">/</span><span>UGA</span><span className="text-red-500 mx-1 text-5xl font-light">/</span>
                        </div>
                    </div>
                </div>
             </div>

             {/* 하단: 설명 대화창 */}
             <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-amber-500 w-full max-w-3xl text-center relative">
                 <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-white border-t-4 border-l-4 border-amber-500 rotate-45"></div>
                 <h3 className="text-amber-600 font-bold text-xl mb-3">사장님의 팁!</h3>
                 <p className="text-amber-900 leading-relaxed text-lg whitespace-pre-wrap font-medium">
                     {gameData.story.story_how_to_bake.text}
                 </p>
             </div>

             {/* 시작 버튼 */}
             <button 
                onClick={() => setStep('activity3')}
                className="mt-8 px-10 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold text-xl shadow-xl flex items-center gap-2 transform hover:scale-105 transition-all border-b-4 border-red-800 active:border-b-0 active:translate-y-1"
             >
                 <Play className="w-6 h-6 fill-current" />
                 실전! 쿠키 만들기 시작
             </button>
          </div>
        )}

        {/* === 활동 3 (쿠키 굽기) === */}
                {/* 완료되면 conclusion(엔딩+교육) 단계로 넘어갑니다 */}
                {step === 'activity3' && (
                  <BakingQuest 
                    rnaSequence={gameData.sequences.rna_thief}
                    codonTable={gameData.codon_table}
                    onComplete={() => setStep('conclusion')}
                  />
                )}

                {/* === 엔딩 및 교육 파트 (별도 파일로 분리됨) === */}
                {step === 'conclusion' && (
                  <GameConclusion 
                    onRestart={() => setStep('intro_welcome')} 
                  />
                )}

              </main>
            </div>
          );
        }
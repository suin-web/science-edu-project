import React, { useState, useEffect } from 'react';
import { DndContext } from '@dnd-kit/core';
import ElementCard from './ElementCard';
import { findSpecialCombo } from './utils';
// 분리하신 BondingZone 컴포넌트를 불러옵니다.
import { BondingZone } from './GameBoardComponents';

// 데이터 로드
import elementData from '../../../public/data/programs/element-battle/elements.json';
import comboRules from '../../../public/data/programs/element-battle/comboRules.json';

export default function GameBoard() {
  // --- 1. 상태 관리 ---
  const [score, setScore] = useState({ player: 0, enemy: 0 });
  const [ap, setAp] = useState(3);
  const [turn, setTurn] = useState<'player' | 'enemy'>('player');
  const [playerHand, setPlayerHand] = useState<any[]>([]);
  const [enemyHand, setEnemyHand] = useState<any[]>([]);
  const [fieldCards, setFieldCards] = useState<any[]>([]);
  const [enemyField, setEnemyField] = useState<any[]>([]);
  const [isGameOver, setIsGameOver] = useState(false);
  const [winner, setWinner] = useState<'player' | 'enemy' | null>(null);
  const [isOver, setIsOver] = useState(false); // 드래그 중인 상태 확인용

  // --- 2. 초기 카드 분배 ---
  useEffect(() => {
    const shuffled = [...elementData.elements].sort(() => 0.5 - Math.random());
    setPlayerHand(shuffled.slice(0, 5));
    setEnemyHand(shuffled.slice(5, 10));
  }, []);

  // --- 3. 승리 판정 (10점 선점) ---
  useEffect(() => {
    if (score.player >= 10) {
      setWinner('player');
      setIsGameOver(true);
    } else if (score.enemy >= 10) {
      setWinner('enemy');
      setIsGameOver(true);
    }
  }, [score]);

  // --- 4. 상대방(AI) 턴 로직 ---
  const runEnemyTurn = async () => {
    // AI가 생각하는 척 지연 시간을 줍니다.
    await new Promise(res => setTimeout(res, 1500));
    
    if (enemyHand.length > 0) {
      const card = enemyHand[0];
      setEnemyField([card]);
      setEnemyHand(prev => prev.slice(1));
      // AI의 결합/공격 로직은 추후 확장이 가능합니다.
    }

    await new Promise(res => setTimeout(res, 1000));
    setAp(3);
    setTurn('player');
  };

  // --- 5. 드래그 앤 드롭 핸들러 ---
  const handleDragOver = (event: any) => setIsOver(!!event.over);
  
  const handleDragEnd = (event: any) => {
    setIsOver(false);
    const { over, active } = event;

    if (turn === 'player' && over && over.id === 'bonding-zone') {
      if (ap <= 0) return alert("행동 포인트(AP)가 부족합니다!");

      const draggedCard = active.data.current;
      const newField = [...fieldCards, draggedCard];
      
      setPlayerHand(prev => prev.filter(c => c.id !== active.id));
      setFieldCards(newField);
      setAp(prev => prev - 1);

      // 결합 판정 실행
      checkBonding(newField);
    }
  };

  const checkBonding = (currentField: any[]) => {
    // 1. 특수 콤보 체크 (H2O 등)
    const special = findSpecialCombo(currentField, comboRules);
    if (special) {
      setScore(prev => ({ ...prev, player: prev.player + special.bonusScore }));
      alert(`${special.name} 완성! 보너스 점수 +${special.bonusScore}`);
      setFieldCards([]);
      return;
    }

    // 2. 일반 결합 체크 (2장일 때)
    if (currentField.length === 2) {
      const [c1, c2] = currentField;
      let bonus = 0;
      if (c1.type !== c2.type) bonus = comboRules.bondingBonuses.ionic.bonusScore;
      else if (c1.type === 'non-metal' && c2.type === 'non-metal') bonus = comboRules.bondingBonuses.covalent.bonusScore;

      if (bonus > 0) {
        setScore(prev => ({ ...prev, player: prev.player + 2 + bonus }));
        setFieldCards([]); // 결합 성공 시 필드 비우기
      }
    }
  };

  return (
    <DndContext onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
      <div className="flex flex-col h-screen bg-slate-950 text-white p-6 overflow-hidden">
        
        {/* 상대방 영역 */}
        <div className="h-1/4 flex justify-between items-center bg-red-900/5 rounded-2xl p-4 border border-red-900/10">
          <div>
            <p className="text-red-500 text-xs font-bold uppercase">Enemy Score</p>
            <p className="text-3xl font-black">{score.enemy}</p>
          </div>
          <div className="flex gap-4">
            {enemyField.map((card, i) => <div key={i} className="scale-75"><ElementCard element={card} /></div>)}
          </div>
          <div className="text-right text-slate-500">
            <p className="text-xs uppercase">Enemy Deck</p>
            <p className="text-xl font-bold">{enemyHand.length}</p>
          </div>
        </div>

        {/* 배틀 필드 */}
        <div className="flex-1 flex flex-col items-center justify-center relative">
          {/* 외부에서 가져온 BondingZone 사용 */}
          <BondingZone isOver={isOver} />
          
          <div className="absolute flex gap-6 pointer-events-none">
            {fieldCards.map((card, i) => <ElementCard key={i} element={card} />)}
          </div>

          {turn === 'player' && !isGameOver && (
            <button 
              onClick={() => { setTurn('enemy'); runEnemyTurn(); }} 
              className="absolute right-0 bottom-4 bg-red-600 px-8 py-3 rounded-full font-bold hover:bg-red-500 transition-all shadow-lg z-20"
            >
              TURN END
            </button>
          )}
        </div>

        {/* 플레이어 영역 */}
        <div className="h-1/3 flex flex-col gap-4">
          <div className="flex justify-between items-end px-4">
            <div className="bg-blue-600 px-6 py-2 rounded-t-xl font-bold">SCORE: {score.player}</div>
            <div className="flex gap-2 pb-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className={`w-4 h-4 rounded-full ${i < ap ? 'bg-yellow-400 shadow-[0_0_10px_#facc15]' : 'bg-slate-800'}`} />
              ))}
            </div>
          </div>
          <div className="flex-1 bg-slate-900/60 rounded-t-3xl border-t border-slate-800 p-6 flex justify-center gap-4">
            {playerHand.map(el => <ElementCard key={el.id} element={el} />)}
          </div>
        </div>

        {/* 결과 팝업 */}
        {isGameOver && (
          <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center backdrop-blur-md">
            <div className="text-center p-12 border border-white/10 rounded-3xl bg-slate-900">
              <h2 className={`text-6xl font-black mb-4 ${winner === 'player' ? 'text-yellow-400' : 'text-red-500'}`}>
                {winner === 'player' ? 'WINNER!' : 'DEFEATED'}
              </h2>
              <p className="text-slate-400 mb-8 font-mono">PLAYER {score.player} : {score.enemy} ENEMY</p>
              <button 
                onClick={() => window.location.reload()} 
                className="bg-white text-black font-bold px-10 py-4 rounded-xl hover:bg-yellow-400 transition-colors"
              >
                RETRY
              </button>
            </div>
          </div>
        )}
      </div>
    </DndContext>
  );
}
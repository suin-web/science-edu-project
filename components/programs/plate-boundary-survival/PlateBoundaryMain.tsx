'use client';

import React, { useState, useEffect, useRef } from 'react';
import GameBoard from './components/GameBoard';
import ActionPanel from './components/ActionPanel';
import PlayerDashboard from './components/PlayerDashboard';
import CardModal from './components/CardModal';
import TechMenuModal from './components/TechMenuModal';
import TradeMenuModal from './components/TradeMenuModal';
import ChanceCardUseModal from './components/ChanceCardUseModal';
import SecretAlertModal from './components/SecretAlertModal';
import GameOverModal from './components/GameOverModal';
import BuildMenuModal, { BUILDING_DATA } from './components/BuildMenuModal';
import BuildingManageModal from './components/BuildingManageModal';
import { drawChanceCard, generateDisasterDeck } from './utils/cardSystem';

const boundaryMap: Record<number, Record<string, string>> = {
  4: { P1: '해양판-대륙판 수렴형', P2: '해양판-해양판 발산형', P3: '대륙판-대륙판 수렴형', P4: '보존형 경계' },
  3: { P1: '대륙판-대륙판 발산형', P2: '해양판-해양판 수렴형', P3: '대륙판-대륙판 수렴형' },
  2: { P1: '해양판-대륙판 수렴형', P2: '보존형 경계' }
};

export default function PlateBoundaryMain() {
  const [globalTurn, setGlobalTurn] = useState(1);
  const maxTurn = 15; 
  const [playerCount, setPlayerCount] = useState(4); 
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);

  const isProcessingRef = useRef(false);

  const [cells, setCells] = useState<({ name: string; isShielded: boolean } | null)[]>(Array(100).fill(null));
  const [disasterDeck, setDisasterDeck] = useState<any[]>([]);
  useEffect(() => { setDisasterDeck(generateDisasterDeck()); }, []);

  const [modalState, setModalState] = useState<{ type: 'none' | 'tech' | 'trade' | 'chance' | 'disaster' | 'secret' | 'trade_receive' | 'game_over'; cardData?: any; tradeData?: any; }>({ type: 'none' });

  const [targetingMode, setTargetingMode] = useState<{ active: boolean; card: any; cardIndex: number | null }>({ active: false, card: null, cardIndex: null });
  const [buildModalInfo, setBuildModalInfo] = useState<{ isOpen: boolean; index: number | null; rebuildMode: boolean; oldCost: number }>({ isOpen: false, index: null, rebuildMode: false, oldCost: 0 });
  const [manageModalInfo, setManageModalInfo] = useState<{ isOpen: boolean; index: number | null }>({ isOpen: false, index: null });

  const [secretMessages, setSecretMessages] = useState<string[]>([]);
  const [useCardModal, setUseCardModal] = useState<{ isOpen: boolean; card: any; ownerId: string; cardIndex: number | null }>({ isOpen: false, card: null, ownerId: '', cardIndex: null });

  const [players, setPlayers] = useState([
    { id: 'P1', name: '플레이어 1', gold: 1000, pop: 500, tech: 0, eqLevel: 0, volLevel: 0, isEvacuating: false, chanceCards: [] as any[], receivedSecrets: [] as string[], pendingTrades: [] as any[] },
    { id: 'P2', name: '플레이어 2', gold: 1000, pop: 500, tech: 0, eqLevel: 0, volLevel: 0, isEvacuating: false, chanceCards: [] as any[], receivedSecrets: [] as string[], pendingTrades: [] as any[] },
    { id: 'P3', name: '플레이어 3', gold: 1000, pop: 500, tech: 0, eqLevel: 0, volLevel: 0, isEvacuating: false, chanceCards: [] as any[], receivedSecrets: [] as string[], pendingTrades: [] as any[] },
    { id: 'P4', name: '플레이어 4', gold: 1000, pop: 500, tech: 0, eqLevel: 0, volLevel: 0, isEvacuating: false, chanceCards: [] as any[], receivedSecrets: [] as string[], pendingTrades: [] as any[] },
  ]);

  const activePlayer = players[activePlayerIndex];
  const [turnPhase, setTurnPhase] = useState<'init' | 'trades' | 'secrets' | 'idle'>('idle');
  const [incomingTrades, setIncomingTrades] = useState<any[]>([]);

  useEffect(() => { if (disasterDeck.length > 0 && modalState.type !== 'game_over') setTurnPhase('init'); }, [activePlayerIndex, globalTurn, disasterDeck.length, modalState.type]);

  useEffect(() => {
    if (turnPhase === 'init') {
      if (activePlayer.pendingTrades.length > 0) {
        setIncomingTrades(activePlayer.pendingTrades);
        setPlayers(prev => prev.map((p, i) => i === activePlayerIndex ? { ...p, pendingTrades: [] } : p));
      }
      setTurnPhase('trades');
    } else if (turnPhase === 'trades') {
      if (modalState.type !== 'none') return; 
      if (incomingTrades.length > 0) setModalState({ type: 'trade_receive', tradeData: incomingTrades[0] });
      else setTurnPhase('secrets'); 
    } else if (turnPhase === 'secrets') {
      const currentDisaster = disasterDeck[globalTurn - 1];
      const nextDisaster = disasterDeck[globalTurn];
      const msgs: string[] = [];
      if (currentDisaster?.type === 'foreshadow') {
        const isFake = currentDisaster.pattern === 'B';
        if (currentDisaster.hazard === 'earthquake' && activePlayer.eqLevel >= 1) msgs.push(isFake ? "이번 지진 전조는 가짜입니다!" : "이번 지진 전조는 진짜입니다!");
        if (currentDisaster.hazard === 'volcano' && activePlayer.volLevel >= 1) msgs.push(isFake ? "이번 화산 전조는 가짜입니다!" : "이번 화산 전조는 진짜입니다!");
      }
      if (nextDisaster?.pattern === 'C') {
        if (nextDisaster.hazard === 'earthquake' && activePlayer.eqLevel >= 2) msgs.push("경고! 다음 턴 기습 지진 발생.");
        if (nextDisaster.hazard === 'volcano' && activePlayer.volLevel >= 2) msgs.push("경고! 다음 턴 기습 화산 폭발 발생.");
      }
      if (msgs.length > 0) {
        setPlayers(prev => prev.map((p, i) => i === activePlayerIndex ? { ...p, receivedSecrets: [...p.receivedSecrets, ...msgs] } : p));
        setSecretMessages(msgs);
        setModalState({ type: 'secret' });
      }
      setTurnPhase('idle');
    }
  }, [turnPhase, incomingTrades, modalState.type]);

  const handleCellClick = (index: number) => {
    const owner = getTerritoryOwner(index);
    if (owner !== activePlayer.id) { alert('자신의 구획에만 상호작용할 수 있습니다!'); return; }

    const cell = cells[index];

    if (targetingMode.active) {
      if (!cell) { alert('이미 건물이 있는 타일을 선택해야 합니다!'); return; }
      
      if (targetingMode.card.id === 'shield') {
        if (cell.isShielded) { alert('이미 방어막이 있습니다.'); return; }
        const newCells = [...cells];
        newCells[index] = { ...cell, isShielded: true };
        setCells(newCells);
        consumeTargetCardAndReset();
      } else if (targetingMode.card.id === 'rebuild') {
        const oldCost = BUILDING_DATA.find(b => b.name === cell.name)?.cost || 0;
        setBuildModalInfo({ isOpen: true, index, rebuildMode: true, oldCost });
      }
      return;
    }

    if (cell) setManageModalInfo({ isOpen: true, index });
    else setBuildModalInfo({ isOpen: true, index, rebuildMode: false, oldCost: 0 });
  };

  const consumeTargetCardAndReset = () => {
    setPlayers(prev => prev.map(p => {
      if (p.id === activePlayer.id && targetingMode.cardIndex !== null) {
        const newCards = [...p.chanceCards];
        newCards.splice(targetingMode.cardIndex, 1);
        return { ...p, chanceCards: newCards };
      }
      return p;
    }));
    setTargetingMode({ active: false, card: null, cardIndex: null });
    alert('카드 효과가 적용되었습니다!');
  };

  const handleBuildCell = (buildingName: string, finalCost: number) => {
    const idx = buildModalInfo.index;
    if (idx === null) return;
    if (activePlayer.gold < finalCost) { alert("자금이 부족합니다!"); return; }
    
    setPlayers(prev => prev.map((p, i) => i === activePlayerIndex ? { ...p, gold: p.gold - finalCost } : p));
    const newCells = [...cells];
    newCells[idx] = { name: buildingName, isShielded: false };
    setCells(newCells);
    
    if (buildModalInfo.rebuildMode) consumeTargetCardAndReset();
    setBuildModalInfo({ isOpen: false, index: null, rebuildMode: false, oldCost: 0 });
  };

  const handleDemolish = () => {
    const idx = manageModalInfo.index;
    if (idx === null || !cells[idx]) return;
    const cost = BUILDING_DATA.find(b => b.name === cells[idx]!.name)?.cost || 0;
    const refund = Math.floor(cost / 2);
    
    setPlayers(prev => prev.map(p => p.id === activePlayer.id ? { ...p, gold: p.gold + refund } : p));
    const newCells = [...cells];
    newCells[idx] = null;
    setCells(newCells);
    setManageModalInfo({ isOpen: false, index: null });
    alert(`건물을 철거하고 ${refund}G를 환급받았습니다.`);
  };

  const handleRetrofit = () => {
    const idx = manageModalInfo.index;
    if (idx === null || !cells[idx]) return;
    if (activePlayer.gold < 100) { alert('자금이 부족합니다! (100G 필요)'); return; }
    
    setPlayers(prev => prev.map(p => p.id === activePlayer.id ? { ...p, gold: p.gold - 100 } : p));
    const newCells = [...cells];
    newCells[idx] = { ...newCells[idx]!, isShielded: true };
    setCells(newCells);
    setManageModalInfo({ isOpen: false, index: null });
    alert('내진 보강 공사 완료! (파괴 1회 면제)');
  };

  const handleEvacuate = () => {
    if (activePlayer.isEvacuating) { alert('이미 긴급 대피령이 발동 중입니다!'); return; }
    if (activePlayer.gold < 300) { alert('자금이 부족합니다! (300G 필요)'); return; }
    if (window.confirm('300G를 소모하여 긴급 대피령을 발동하시겠습니까?\n(다음 턴 메인 재해 시 인구 감소를 100% 방어합니다)')) {
      setPlayers(prev => prev.map(p => p.id === activePlayer.id ? { ...p, gold: p.gold - 300, isEvacuating: true } : p));
    }
  };

  const handleTechUpgrade = (techType: 'earthquake' | 'volcano', level: number, cost: number) => {
    setPlayers(prev => prev.map((p, i) => {
      if (i === activePlayerIndex) {
        return { ...p, tech: p.tech - cost, eqLevel: techType === 'earthquake' ? level : p.eqLevel, volLevel: techType === 'volcano' ? level : p.volLevel };
      }
      return p;
    }));
  };

  const handleOpenChanceCard = (ownerId: string, card: any, index: number) => {
    setUseCardModal({ isOpen: true, card, ownerId, cardIndex: index });
  };

  const executeChanceCard = (card: any, ownerId: string) => {
    if (card.id === 'rebuild' || card.id === 'shield') {
      setTargetingMode({ active: true, card, cardIndex: useCardModal.cardIndex });
      setUseCardModal({ isOpen: false, card: null, ownerId: '', cardIndex: null });
      return;
    }

    let richestId = '';
    if (card.id === 'steal') {
      let maxGold = -1;
      players.forEach(p => { if (p.id !== ownerId && p.gold > maxGold) { maxGold = p.gold; richestId = p.id; } });
    }

    setPlayers(prev => prev.map(p => {
      let newGold = p.gold; let newPop = p.pop; let newTech = p.tech;
      if (p.id !== ownerId) {
        if (card.id === 'steal' && p.id === richestId) return { ...p, gold: Math.max(0, p.gold - 300) }; 
        return p;
      }
      if (card.id === 'gov_fund') newGold += 500;
      if (card.id === 'refugee') newPop += 200;
      if (card.id === 'geologist') newTech += 50;
      if (card.id === 'steal') newGold += 300; 

      const newCards = [...p.chanceCards];
      if (useCardModal.cardIndex !== null) newCards.splice(useCardModal.cardIndex, 1);
      return { ...p, gold: newGold, pop: newPop, tech: newTech, chanceCards: newCards };
    }));
    
    setUseCardModal({ isOpen: false, card: null, ownerId: '', cardIndex: null });
    alert(`${card.name} 적용 완료!`);
  };

  const handleEndPlayerTurn = () => {
    if (isProcessingRef.current || modalState.type !== 'none') return;
    isProcessingRef.current = true;

    // 💡 턴 넘길 때 무조건 타겟 지정 모드 해제
    if (targetingMode.active) {
      setTargetingMode({ active: false, card: null, cardIndex: null });
    }

    const newCard = drawChanceCard();
    if (activePlayer.chanceCards.length < 3) {
      setPlayers(prev => prev.map((p, i) => i === activePlayerIndex ? { ...p, chanceCards: [...p.chanceCards, newCard] } : p));
    }
    setModalState({ type: 'chance', cardData: newCard });

    setTimeout(() => { isProcessingRef.current = false; }, 300);
  };

  const handleCloseCardModal = () => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;

    if (modalState.type === 'chance') {
      const nextIndex = activePlayerIndex + 1;
      if (nextIndex >= playerCount) {
        const currentDisaster = disasterDeck[globalTurn - 1];
        setModalState({ type: 'disaster', cardData: currentDisaster });
      } else {
        setActivePlayerIndex(nextIndex);
        setModalState({ type: 'none' });
      }
    } else if (modalState.type === 'disaster') {
      let newPlayers = [...players];
      let newCells = [...cells];
      const disasterTitle = modalState.cardData?.title || '';

      if (disasterTitle.includes('규모 8.0 강진') || disasterTitle.includes('규모 7.5 강진')) {
        newCells = newCells.map((cell, idx) => {
          if (!cell) return cell;
          const owner = newPlayers.find(p => p.id === getTerritoryOwner(idx));
          // 내진 설계 2 미만일 경우 50% 확률로 타격
          if (owner && owner.eqLevel < 2 && Math.random() < 0.5) {
             // 💡 방어막이 있으면 파괴하는 대신 방어막(isShielded)만 벗김
             if (cell.isShielded) return { ...cell, isShielded: false }; 
             return null; 
          }
          return cell;
        });
      } else if (disasterTitle.includes('대규모 폭발')) {
        newPlayers.forEach(p => { 
          if (p.volLevel < 2 && !p.isEvacuating) p.pop = Math.floor(p.pop * 0.6); 
        });
        newCells = newCells.map((cell, idx) => {
          if (!cell) return cell;
          const owner = newPlayers.find(p => p.id === getTerritoryOwner(idx));
          if (owner && owner.volLevel < 2 && Math.random() < 0.5) {
             // 💡 방어막이 있으면 파괴하는 대신 방어막(isShielded)만 벗김
             if (cell.isShielded) return { ...cell, isShielded: false };
             return null;
          }
          return cell;
        });
      }

      newPlayers.forEach(p => p.isEvacuating = false);

      newCells.forEach((cell, idx) => {
        if (!cell) return;
        const pIdx = newPlayers.findIndex(p => p.id === getTerritoryOwner(idx));
        if (pIdx === -1) return;
        if (cell.name === '주거 단지') newPlayers[pIdx].pop += 50;
        if (cell.name === '연구소') { newPlayers[pIdx].gold -= 10; newPlayers[pIdx].tech += 10; }
        if (cell.name === '지열 발전소') newPlayers[pIdx].gold += 500;
      });

      newPlayers.forEach(p => { p.gold += 100; });

      setCells(newCells);
      setPlayers(newPlayers);
      if (globalTurn >= maxTurn) setModalState({ type: 'game_over' });
      else { setGlobalTurn(prev => prev + 1); setActivePlayerIndex(0); setModalState({ type: 'none' }); }
    }
    
    setTimeout(() => { isProcessingRef.current = false; }, 300);
  };

  const getTerritoryOwner = (index: number) => {
    const row = Math.floor(index / 10);
    const col = index % 10;
    if (playerCount === 4) { return row < 5 && col < 5 ? 'P1' : row < 5 && col >= 5 ? 'P2' : row >= 5 && col < 5 ? 'P3' : 'P4'; }
    else if (playerCount === 3) { return row <= 2 ? 'P1' : (row <= 6 ? 'P2' : 'P3'); }
    else { return col < 5 ? 'P1' : 'P2'; }
  };

  const currentPlayersList = players.slice(0, playerCount).map(p => ({ ...p, boundary: boundaryMap[playerCount]?.[p.id] || '' }));
  let leftPlayers: typeof currentPlayersList = []; let rightPlayers: typeof currentPlayersList = [];
  if (playerCount === 4) { leftPlayers = currentPlayersList.filter(p => p.id === 'P1' || p.id === 'P3'); rightPlayers = currentPlayersList.filter(p => p.id === 'P2' || p.id === 'P4'); }
  else if (playerCount === 3) { rightPlayers = currentPlayersList; }
  else if (playerCount === 2) { leftPlayers = currentPlayersList.filter(p => p.id === 'P1'); rightPlayers = currentPlayersList.filter(p => p.id === 'P2'); }

  return (
    <div className="w-full max-w-7xl h-[90vh] bg-[#121A2F] border border-slate-700/50 rounded-2xl shadow-2xl p-6 flex flex-col text-white relative mx-auto my-4 overflow-hidden">
      
      <SecretAlertModal isOpen={modalState.type === 'secret'} playerName={activePlayer.name} messages={secretMessages} onClose={() => setModalState({ type: 'none' })} />

      <div className="flex justify-between items-center mb-2 pb-4 border-b border-slate-700/50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
          <h1 className="text-2xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
            익스트림 시티: 판 경계에서 살아남기
          </h1>
        </div>
        <div className="px-6 py-2 bg-[#0A0F1C] border border-slate-600 rounded-full font-mono text-lg shadow-inner flex items-center gap-4">
          <div className="text-xs flex gap-1 mr-4 border-r border-slate-600 pr-4">
            <button onClick={() => {setPlayerCount(2); setActivePlayerIndex(0); setCells(Array(100).fill(null));}} className={`px-2 py-1 rounded ${playerCount===2 ? 'bg-cyan-600' : 'bg-slate-700'}`}>2인</button>
            <button onClick={() => {setPlayerCount(3); setActivePlayerIndex(0); setCells(Array(100).fill(null));}} className={`px-2 py-1 rounded ${playerCount===3 ? 'bg-cyan-600' : 'bg-slate-700'}`}>3인</button>
            <button onClick={() => {setPlayerCount(4); setActivePlayerIndex(0); setCells(Array(100).fill(null));}} className={`px-2 py-1 rounded ${playerCount===4 ? 'bg-cyan-600' : 'bg-slate-700'}`}>4인</button>
          </div>
          <div><span className="text-slate-400 text-sm mr-2">턴수</span><span className="text-blue-400 font-bold">{globalTurn}</span><span className="text-slate-500"> / {maxTurn}</span></div>
        </div>
      </div>

      <div className="w-full bg-slate-800/80 border border-slate-600 py-3 rounded-lg text-center mb-4 flex-shrink-0 shadow-md">
        {targetingMode.active ? (
          <div className="flex items-center justify-center gap-4">
            <span className="text-xl font-bold text-cyan-400">[{activePlayer.name}의 차례입니다]</span>
            <span className="text-yellow-400 font-bold animate-pulse">🎯 타겟 지정 모드: 초록색으로 빛나는 건물을 클릭하세요!</span>
            {/* 💡 타겟 지정 모드 취소 버튼 추가 */}
            <button 
              onClick={() => setTargetingMode({ active: false, card: null, cardIndex: null })} 
              className="px-4 py-1 bg-red-900/50 hover:bg-red-800 text-red-300 rounded border border-red-700 text-sm font-bold transition-all"
            >
              사용 취소
            </button>
          </div>
        ) : (
          <div>
             <span className="text-xl font-bold text-cyan-400 mr-2">[{activePlayer.name}의 차례입니다]</span>
             <span className="text-slate-300 text-sm">빈 그리드를 클릭해 건물을 짓거나, 지어진 건물을 클릭해 관리(철거/보강)할 수 있습니다.</span>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 flex justify-center items-center gap-8 min-h-0">
          {leftPlayers.length > 0 && <PlayerDashboard players={leftPlayers} activePlayerId={activePlayer.id} onCardClick={handleOpenChanceCard} />}
          
          <div className="w-full max-w-[450px] flex-shrink-0 relative">
            <GameBoard 
              playerCount={playerCount} 
              activePlayerId={activePlayer.id} // 💡 넘겨줌
              cells={cells} 
              evacuatingPlayers={players.filter(p => p.isEvacuating).map(p => p.id)} 
              targetingModeActive={targetingMode.active} // 💡 넘겨줌
              getTerritoryOwner={getTerritoryOwner} 
              onCellClick={handleCellClick} 
            />
          </div>
          
          {rightPlayers.length > 0 && <PlayerDashboard players={rightPlayers} activePlayerId={activePlayer.id} onCardClick={handleOpenChanceCard} />}
        </div>

        <div className="mt-4 flex-shrink-0">
          <ActionPanel onOpenTech={() => setModalState({ type: 'tech' })} onOpenTrade={() => setModalState({ type: 'trade' })} onEvacuate={handleEvacuate} onNextTurn={handleEndPlayerTurn} />
        </div>
      </div>

      <BuildMenuModal isOpen={buildModalInfo.isOpen} cellIndex={buildModalInfo.index} rebuildMode={buildModalInfo.rebuildMode} oldBuildingCost={buildModalInfo.oldCost} onClose={() => { setBuildModalInfo({ isOpen: false, index: null, rebuildMode: false, oldCost: 0 }); if(targetingMode.active) setTargetingMode({ active: false, card: null, cardIndex: null }); }} onBuild={handleBuildCell} />
      <BuildingManageModal isOpen={manageModalInfo.isOpen} cellIndex={manageModalInfo.index} buildingName={cells[manageModalInfo.index || 0]?.name || ''} isShielded={cells[manageModalInfo.index || 0]?.isShielded || false} refundAmount={Math.floor((BUILDING_DATA.find(b => b.name === cells[manageModalInfo.index || 0]?.name)?.cost || 0) / 2)} onClose={() => setManageModalInfo({ isOpen: false, index: null })} onDemolish={handleDemolish} onRetrofit={handleRetrofit} />
      <TechMenuModal isOpen={modalState.type === 'tech'} currentPlayerTech={activePlayer.tech} eqLevel={activePlayer.eqLevel} volLevel={activePlayer.volLevel} onClose={() => setModalState({ type: 'none' })} onUpgrade={handleTechUpgrade} />
      
      {modalState.type === 'trade_receive' && modalState.tradeData && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121A2F] p-8 rounded-xl border-2 border-green-500 max-w-sm text-center shadow-2xl">
             <h2 className="text-2xl text-green-400 font-bold mb-2">제안 수신</h2>
             <div className="text-slate-300 mb-6 text-sm">
                <span className="text-cyan-400 font-bold">{modalState.tradeData.fromName}</span>님으로부터 온 제안입니다.
             </div>
             <div className="flex gap-3">
                <button onClick={() => { setIncomingTrades(prev => prev.slice(1)); setModalState({ type: 'none' }); }} className="flex-1 bg-slate-700 hover:bg-slate-600 py-3 rounded-lg text-white font-bold transition-colors">닫기</button>
             </div>
          </div>
        </div>
      )}

      <TradeMenuModal isOpen={modalState.type === 'trade'} activePlayer={activePlayer} players={players.slice(0, playerCount)} onClose={() => setModalState({ type: 'none' })} onSendTrade={(payload) => { setPlayers(prev => prev.map(p => p.id === payload.targetId ? { ...p, pendingTrades: [...p.pendingTrades, payload] } : p)); alert(`제안 전송 완료!`); }} />
      <ChanceCardUseModal isOpen={useCardModal.isOpen} card={useCardModal.card} ownerId={useCardModal.ownerId} activePlayerId={activePlayer.id} activePlayerName={activePlayer.name} onClose={() => setUseCardModal({ isOpen: false, card: null, ownerId: '', cardIndex: null })} onUse={executeChanceCard} />
      {modalState.type === 'chance' && modalState.cardData && <CardModal isOpen={true} type="chance" title={`[찬스] ${modalState.cardData.name}`} description={`${modalState.cardData.desc} (손패 한도: 최대 3장)`} onClose={handleCloseCardModal} />}
      {modalState.type === 'disaster' && modalState.cardData && <CardModal isOpen={true} type="disaster" title={modalState.cardData.title} description={modalState.cardData.desc} onClose={handleCloseCardModal} />}
      <GameOverModal isOpen={modalState.type === 'game_over'} players={players.slice(0, playerCount)} />
    </div>
  );
}
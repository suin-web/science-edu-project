'use client';

import React, { useState, useEffect } from 'react';

interface TradeMenuModalProps {
  isOpen: boolean;
  activePlayer: any;
  players: any[];
  onClose: () => void;
  onSendTrade: (payload: any) => void;
}

export default function TradeMenuModal({ isOpen, activePlayer, players, onClose, onSendTrade }: TradeMenuModalProps) {
  const [tradeType, setTradeType] = useState<'info' | 'exchange'>('info');
  const [targetPlayerId, setTargetPlayerId] = useState('');
  
  const [selectedSecretIdx, setSelectedSecretIdx] = useState<number | ''>('');
  const [showSecret, setShowSecret] = useState(false);

  const [reqType, setReqType] = useState<'gold' | 'tech'>('gold');
  const [reqAmount, setReqAmount] = useState<number | ''>('');
  
  const [offerType, setOfferType] = useState<'gold' | 'tech'>('gold');
  const [offerAmount, setOfferAmount] = useState<number | ''>('');

  // 💡 [핵심 수정 사항] 창이 새로 열릴 때마다 모든 입력값을 완벽하게 초기화 (이전 플레이어 정보 노출 방지)
  useEffect(() => {
    if (isOpen) {
      setTradeType('info');
      setTargetPlayerId('');
      setSelectedSecretIdx('');
      setShowSecret(false);
      setReqType('gold');
      setReqAmount('');
      setOfferType('gold');
      setOfferAmount('');
    }
  }, [isOpen]);

  // 탭이나 대상을 바꿀 때 세부 입력값 초기화
  useEffect(() => {
    setReqAmount('');
    setOfferAmount('');
    setSelectedSecretIdx('');
    setShowSecret(false);
  }, [tradeType, targetPlayerId, reqType, offerType]);

  if (!isOpen) return null;

  const targetPlayer = players.find(p => p.id === targetPlayerId);

  const handleOfferAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value === '') { setOfferAmount(''); return; }
    let val = Number(e.target.value);
    if (val > activePlayer[offerType]) val = activePlayer[offerType]; 
    setOfferAmount(val);
  };

  const handleReqAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value === '') { setReqAmount(''); return; }
    let val = Number(e.target.value);
    if (targetPlayer && val > targetPlayer[reqType]) val = targetPlayer[reqType]; 
    setReqAmount(val);
  };

  const handleSendTrade = () => {
    if (!targetPlayerId) return alert('거래 대상을 선택하세요.');
    const targetName = targetPlayer?.name;

    if (tradeType === 'info') {
      if (selectedSecretIdx === '') return alert('보낼 기밀 정보를 선택하세요.');
      if (reqAmount === '' || Number(reqAmount) <= 0) return alert('요구할 자원을 정확히 입력하세요.');
      
      onSendTrade({
        type: 'info',
        fromId: activePlayer.id,
        fromName: activePlayer.name,
        targetId: targetPlayerId,
        targetName: targetName,
        reqType,
        reqAmount: Number(reqAmount),
        secretText: activePlayer.receivedSecrets[selectedSecretIdx]
      });
    } else {
      if (offerAmount === '' || Number(offerAmount) <= 0) return alert('내가 줄 자원을 정확히 입력하세요.');
      if (reqAmount === '' || Number(reqAmount) <= 0) return alert('요구할 자원을 정확히 입력하세요.');
      
      onSendTrade({
        type: 'exchange',
        fromId: activePlayer.id,
        fromName: activePlayer.name,
        targetId: targetPlayerId,
        targetName: targetName,
        offerType,
        offerAmount: Number(offerAmount),
        reqType,
        reqAmount: Number(reqAmount),
      });
    }
    
    onClose(); 
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] backdrop-blur-sm">
      <div className="w-[480px] bg-[#121A2F] border-2 border-green-500/50 rounded-xl p-6 shadow-2xl flex flex-col">
        <h2 className="text-xl font-bold text-green-400 mb-2 border-b border-slate-700 pb-2 text-center">
          실시간 무역 및 첩보
        </h2>
        
        <div className="flex gap-2 mb-4 bg-slate-800 p-1 rounded-lg">
          <button onClick={() => setTradeType('info')} className={`flex-1 py-1 text-sm font-bold rounded transition-colors ${tradeType === 'info' ? 'bg-green-600 text-white' : 'text-slate-400'}`}>정보 판매</button>
          <button onClick={() => setTradeType('exchange')} className={`flex-1 py-1 text-sm font-bold rounded transition-colors ${tradeType === 'exchange' ? 'bg-yellow-600 text-white' : 'text-slate-400'}`}>자원 교환</button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-slate-400 block mb-1">거래 대상</label>
            <select 
              className="w-full bg-[#1A233A] text-white p-2 rounded border border-slate-600 focus:border-green-500 outline-none"
              value={targetPlayerId}
              onChange={(e) => setTargetPlayerId(e.target.value)}
            >
              <option value="">대상을 선택하세요</option>
              {players.filter(p => p.id !== activePlayer.id).map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {targetPlayerId && tradeType === 'info' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <label className="text-xs text-red-400 font-bold block mb-1">줄 것: 기밀 정보</label>
                {activePlayer.receivedSecrets?.length > 0 ? (
                  <div className="flex gap-2">
                    <select 
                      className="flex-1 bg-[#1A233A] text-white p-2 rounded border border-slate-600 outline-none text-sm"
                      value={selectedSecretIdx}
                      onChange={(e) => { setSelectedSecretIdx(Number(e.target.value)); setShowSecret(false); }}
                    >
                      <option value="">보유한 정보 선택</option>
                      {activePlayer.receivedSecrets.map((_: any, idx: number) => (
                        <option key={idx} value={idx}>수집된 기밀 문서 #{idx + 1}</option>
                      ))}
                    </select>
                    <button onClick={() => setShowSecret(!showSecret)} disabled={selectedSecretIdx === ''} className="px-3 bg-slate-700 text-slate-300 rounded hover:bg-slate-600 disabled:opacity-50 text-sm">
                      {showSecret ? '숨기기' : '내용 보기'}
                    </button>
                  </div>
                ) : (
                  <div className="text-sm text-red-400">보유 중인 1급 기밀 정보가 없습니다.</div>
                )}
                {showSecret && selectedSecretIdx !== '' && (
                  <div className="mt-2 p-3 bg-slate-900 border border-slate-600 rounded text-sm text-cyan-300">{activePlayer.receivedSecrets[selectedSecretIdx]}</div>
                )}
              </div>

              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <label className="text-xs text-green-400 font-bold block mb-1">받을 것: 자원 요구</label>
                <div className="flex gap-2 mb-1">
                  <select className="w-1/3 bg-[#1A233A] text-white p-2 rounded border border-slate-600" value={reqType} onChange={(e) => setReqType(e.target.value as any)}>
                    <option value="gold">자금 (G)</option>
                    <option value="tech">연구 (Pts)</option>
                  </select>
                  <input type="number" className="flex-1 bg-[#1A233A] text-white font-mono p-2 rounded border border-slate-600" placeholder="요구 수량 입력" value={reqAmount} onChange={handleReqAmountChange}/>
                </div>
                <p className="text-[10px] text-slate-400 text-right">
                  선택한 상대의 현재 보유량: <span className="font-bold text-white">{targetPlayer[reqType]}</span> {reqType === 'gold' ? 'G' : 'Pts'}
                </p>
              </div>
            </div>
          )}

          {targetPlayerId && tradeType === 'exchange' && (
             <div className="space-y-4 animate-fadeIn">
                <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                  <label className="text-xs text-red-400 font-bold block mb-1">내가 줄 자원</label>
                  <div className="flex gap-2 mb-1">
                    <select className="w-1/3 bg-[#1A233A] text-white p-2 rounded border border-slate-600" value={offerType} onChange={(e) => setOfferType(e.target.value as any)}>
                      <option value="gold">자금 (G)</option>
                      <option value="tech">연구 (Pts)</option>
                    </select>
                    <input type="number" className="flex-1 bg-[#1A233A] text-white font-mono p-2 rounded border border-slate-600" placeholder="제공 수량 입력" value={offerAmount} onChange={handleOfferAmountChange}/>
                  </div>
                  <p className="text-[10px] text-slate-400 text-right">
                    나의 현재 보유량: <span className="font-bold text-white">{activePlayer[offerType]}</span> {offerType === 'gold' ? 'G' : 'Pts'}
                  </p>
                </div>

                <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                  <label className="text-xs text-green-400 font-bold block mb-1">상대방에게 요구할 자원</label>
                  <div className="flex gap-2 mb-1">
                    <select className="w-1/3 bg-[#1A233A] text-white p-2 rounded border border-slate-600" value={reqType} onChange={(e) => setReqType(e.target.value as any)}>
                      <option value="gold">자금 (G)</option>
                      <option value="tech">연구 (Pts)</option>
                    </select>
                    <input type="number" className="flex-1 bg-[#1A233A] text-white font-mono p-2 rounded border border-slate-600" placeholder="요구 수량 입력" value={reqAmount} onChange={handleReqAmountChange}/>
                  </div>
                  <p className="text-[10px] text-slate-400 text-right">
                    선택한 상대의 현재 보유량: <span className="font-bold text-white">{targetPlayer[reqType]}</span> {reqType === 'gold' ? 'G' : 'Pts'}
                  </p>
                </div>
             </div>
          )}
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold transition-colors">취소</button>
          <button onClick={handleSendTrade} className="flex-1 py-3 bg-green-600 hover:bg-green-500 text-white rounded-lg font-bold transition-colors">
            제안 전송하기
          </button>
        </div>
      </div>
    </div>
  );
}
import React, { useEffect, useState } from 'react';
import { GameStatus, CardColor, Card as CardInterface } from './types';
import { PlayerHand } from './components/PlayerHand';
import { Table } from './components/Table';
import { Opponents } from './components/Opponents';
import { ColorPicker } from './components/ColorPicker';
import { GameRules } from './components/GameRules';
import { isValidMove } from './game/utils';
import { socket } from './net/socket';
import { initialState } from './game/reducer';
import { useLanguage } from './i18n';

const EMOJIS = [
  '😂', '😡', '🤔', '👏', '😭', '🤡', '❤️', '⏱️',
  '👍', '👎', '🎉', '💀', '🤯', '🎃', '👀', '🤝' 
];

// Audio Synthesis (Web Audio API)
const playSound = (type: 'play' | 'uno' | 'win' | 'notify') => {
  try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;

      if (type === 'play') {
        // Pop sound
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.15);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'uno') {
        // Alert sound
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.linearRampToValueAtTime(880, now + 0.1);
        osc.frequency.setValueAtTime(440, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'win') {
        // Victory slide
        osc.type = 'square';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.5);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.8);
        osc.start(now);
        osc.stop(now + 0.8);
      } else if (type === 'notify') {
         // Gentle ping
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
      }
  } catch (e) {
      console.error("Audio play failed", e);
  }
};

export default function App() {
  const { t, lang, setLang } = useLanguage();
  // Networked State
  const [state, setState] = useState(initialState);
  
  // Local UI State
  const [pendingWildCard, setPendingWildCard] = useState<CardInterface | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [reactions, setReactions] = useState<Record<string, string>>({});
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  // Lobby UI State
  const [lobbyMode, setLobbyMode] = useState<'create' | 'join'>('create');
  const [hostIp, setHostIp] = useState('');
  const [hostPort, setHostPort] = useState('3000');

  // 1. Subscribe to Server Updates (socket.on)
  useEffect(() => {
    const unsubscribe = socket.subscribe((newState) => {
      setState(newState);
    });
    return unsubscribe;
  }, []);

  // Effect: Winner Sound
  useEffect(() => {
    if (state.winner) {
      playSound('win');
    }
  }, [state.winner?.id]);

  useEffect(() => {
    const unsubscribe = socket.onEmoji(({ playerId, emoji }) => {
      setReactions(prev => ({ ...prev, [playerId]: emoji }));
      setTimeout(() => {
        setReactions(prev => {
          const next = { ...prev };
          delete next[playerId];
          return next;
        });
      }, 3000);
    });
    return unsubscribe;
  }, []);

  // Note: Bot Logic has been moved to net/socket.ts (The Server)

  // Handle Player Move
  const handleHumanPlay = (card: CardInterface) => {
    if (card.color === CardColor.BLACK) {
      setPendingWildCard(card);
      setShowColorPicker(true);
    } else {
      socket.emit({ 
        type: 'PLAY_CARD', 
        payload: { playerId: socket.id, cardId: card.id } 
      });
      playSound('play');
    }
  };

  const handleColorSelect = (color: CardColor) => {
    if (pendingWildCard) {
      socket.emit({ 
        type: 'PLAY_CARD', 
        payload: { playerId: socket.id, cardId: pendingWildCard.id, chosenColor: color } 
      });
      setPendingWildCard(null);
      setShowColorPicker(false);
      playSound('play');
    }
  };

  const handleDraw = () => {
     socket.emit({ type: 'DRAW_CARD', payload: { playerId: socket.id } });
     playSound('notify');
  };

  // Lobby Screen
  if (state.status === GameStatus.LOBBY) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 relative">
        <div className="absolute top-4 right-4 z-10 flex gap-2">
           <button 
             onClick={() => setShowRules(true)} 
             className="bg-gray-800 text-white border border-gray-600 px-4 py-2 rounded-full shadow hover:bg-gray-700"
           >
             {t('rules')}
           </button>
          <button onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} className="bg-gray-800 text-white border border-gray-600 px-4 py-2 rounded-full shadow hover:bg-gray-700">
            {lang === 'zh' ? 'EN' : '中文'}
          </button>
        </div>
        
        {showRules && <GameRules onClose={() => setShowRules(false)} />}
        
        <div className="max-w-md w-full bg-gray-800 p-8 rounded-2xl shadow-2xl border border-gray-700 text-center">
          <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-yellow-400 to-green-500 mb-2 italic transform -rotate-2">
            {t('appTitle')}
          </h1>
          <p className="text-gray-400 mb-6">{t('appSubtitle')}</p>
          
          {/* Mode Tabs */}
          <div className="flex bg-gray-700 rounded-lg p-1 mb-6">
            <button 
              onClick={() => setLobbyMode('create')}
              className={`flex-1 py-2 rounded-md font-bold transition-all ${lobbyMode === 'create' ? 'bg-gray-600 text-white shadow-md' : 'text-gray-400 hover:text-gray-200'}`}
            >
              {t('createRoom')}
            </button>
            <button 
              onClick={() => setLobbyMode('join')}
              className={`flex-1 py-2 rounded-md font-bold transition-all ${lobbyMode === 'join' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:text-gray-200'}`}
            >
              {t('joinRoom')}
            </button>
          </div>

          <div className="space-y-4 text-left">
            <div>
              <label className="block text-gray-400 text-sm font-bold mb-2">{t('nickname')}</label>
              <input 
                type="text" 
                placeholder={t('enterNickname')}
                className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
              />
            </div>

            {lobbyMode === 'join' && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="mb-4">
                  <label className="block text-gray-400 text-sm font-bold mb-2">{t('roomId')}</label>
                  <input 
                    type="text" 
                    placeholder={t('enterRoomId')}
                    className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors font-mono uppercase"
                    value={hostIp}
                    onChange={(e) => setHostIp(e.target.value.toUpperCase())}
                  />
                </div>
              </div>
            )}

            <button 
              onClick={() => {
                if (lobbyMode === 'create') {
                  socket.emit({ type: 'CREATE_ROOM', payload: { roomId: 'LAN-HOST', playerName: playerName || 'Host' } });
                } else {
                   socket.emit({ 
                     type: 'JOIN_GAME', 
                     payload: { 
                       ip: hostIp, 
                       port: '0', 
                       playerName: playerName || 'Guest' 
                     } 
                   });
                }
              }}
              className={`w-full font-bold py-4 rounded-xl shadow-lg transition-transform hover:scale-105 active:scale-95 text-white
                ${lobbyMode === 'create' ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-400 hover:to-green-500' : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500'}
              `}
            >
              {lobbyMode === 'create' ? t('createRoom') : t('joinRoom')}
            </button>
            
            <div className="text-xs text-gray-500 mt-4 text-center">
              {lobbyMode === 'join' ? t('wifiNote') : t('hostNote')}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Waiting Room
  if (state.status === GameStatus.WAITING) {
    const myPlayer = state.players.find(p => p.id === socket.id);
    const isHost = myPlayer?.isHost;
    // Check if enough players and everyone is ready
    const allReady = state.players.length > 1 && state.players.every(p => p.isReady);

    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 relative">
        <div className="absolute top-4 right-4 z-10 flex gap-2">
           <button 
             onClick={() => setShowRules(true)} 
             className="bg-gray-800 text-white border border-gray-600 px-4 py-2 rounded-full shadow hover:bg-gray-700"
           >
             {t('rules')}
           </button>
           <button onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} className="bg-gray-800 text-white border border-gray-600 px-4 py-2 rounded-full shadow hover:bg-gray-700">
             {lang === 'zh' ? 'EN' : '中文'}
           </button>
        </div>
        {showRules && <GameRules onClose={() => setShowRules(false)} />}
        <div className="max-w-2xl w-full bg-gray-800 p-8 rounded-2xl shadow-2xl border border-gray-700">
           <div className="flex justify-between items-center mb-8 border-b border-gray-700 pb-4">
              <div>
                <h2 className="text-3xl font-bold text-white">{t('roomLobby')}</h2>
                <div className="text-gray-400 font-mono text-sm mt-1">ID: <span className="text-blue-400">{state.roomId}</span></div>
              </div>
              <div className="bg-yellow-500/10 text-yellow-500 px-4 py-2 rounded-lg text-sm font-bold animate-pulse">
                 {t('waitingForPlayers')}
              </div>
           </div>

           <div className="grid grid-cols-2 gap-4 mb-8">
              {state.players.map((p, i) => (
                <div 
                  key={p.id || i} 
                  className="bg-gray-800 p-4 rounded-xl flex items-center gap-4 border border-gray-600 relative overflow-hidden transition-all"
                >
                   <div className="w-12 h-12 bg-gray-600 rounded-full flex items-center justify-center text-2xl shadow-inner relative">
                     {p.avatar}
                      {p.isHost && (
                        <div className="absolute -top-1 -right-1 text-xs" title="Room Host">👑</div>
                     )}
                   </div>
                   <div className="flex-1">
                     <div className="text-white font-bold flex items-center gap-2">
                        {p.name}
                     </div>
                     <div className="flex items-center gap-2 text-xs">
                         {p.isReady ? <span className="text-green-400 font-bold">{t('ready')}</span> : <span className="text-red-400">{t('notReady')}</span>}
                     </div>
                   </div>
                </div>
              ))}
              {Array.from({ length: 6 - state.players.length }).map((_, i) => (
                 <div key={`empty-${i}`} className="bg-gray-700/30 p-4 rounded-xl flex items-center gap-4 border border-dashed border-gray-600 text-gray-500">
                    <div className="w-12 h-12 rounded-full border-2 border-dashed border-gray-600 flex items-center justify-center">?</div>
                    <div>{t('emptySlot')}</div>
                 </div>
              ))}
           </div>

           <div className="flex gap-4">
             {/* Not ready yet */}
             {!myPlayer?.isReady && (
                 <button 
                    onClick={() => socket.emit({ type: 'PLAYER_READY', payload: { roomId: state.roomId } })}
                    className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl shadow-lg transition-transform hover:scale-[1.02] active:scale-95"
                 >
                   {t('readyUp')}
                 </button>
             )}

            {/* Ready, waiting for others or start */}
             {myPlayer?.isReady && !isHost && (
                 <div className="flex-1 bg-gray-700 text-green-400 font-bold py-4 rounded-xl text-center border border-green-500/30 flex items-center justify-center">
                   {t('youAreReady')}
                 </div>
             )}

             {isHost && (
                <button 
                    onClick={() => socket.emit({ type: 'START_GAME', payload: null })}
                    disabled={!allReady}
                    className={`flex-1 font-bold py-4 rounded-xl shadow-lg transition-all
                        ${allReady 
                            ? 'bg-yellow-500 hover:bg-yellow-400 text-black hover:scale-[1.02] active:scale-95' 
                            : 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-50'}
                    `}
                >
                {t('startGame')} ({state.players.length}/6)
                </button>
             )}
           </div>
           
           <div className="mt-6 text-center text-gray-500 text-sm">
             {t('shareRoomId')} <span className="text-white font-mono select-all bg-gray-700 px-2 py-1 rounded">{state.roomId}</span>
           </div>
        </div>
      </div>
    );
  }

  const humanPlayer = state.players.find(p => p.id === socket.id);
  const topCard = state.discardPile && state.discardPile.length > 0
    ? state.discardPile[state.discardPile.length - 1]
    : null;
  const deckCount = state.deck ? state.deck.length : (state as any).deckCount || 0;
  const isMyTurn = humanPlayer ? state.players[state.currentPlayerIndex]?.id === humanPlayer.id : false;

  if (!humanPlayer || !topCard) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        {t('waitingGameState')}
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-gradient-to-br from-gray-800 to-gray-900 overflow-hidden relative">
      <style>{`
        @keyframes emoji-float {
          0% { opacity: 0; transform: scale(0.5) translateY(20px); }
          10% { opacity: 1; transform: scale(1.2) translateY(0); }
          80% { opacity: 1; transform: scale(1) translateY(0); }
          100% { opacity: 0; transform: scale(0.8) translateY(-40px); }
        }
      `}</style>
      <div className="absolute top-4 right-4 z-50 flex gap-2">
        <button 
           onClick={() => setShowRules(true)} 
           className="bg-black/40 backdrop-blur-md text-white border border-white/20 px-3 py-1 rounded-full hover:bg-white/10 text-xs"
        >
          {t('rules')}
        </button>
        <button onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} className="bg-black/40 backdrop-blur-md text-white border border-white/20 px-3 py-1 rounded-full hover:bg-white/10 text-xs">
          {lang === 'zh' ? 'EN' : '中文'}
        </button>
      </div>
      
      {showRules && <GameRules onClose={() => setShowRules(false)} />}
      
      {/* Game Over Modal */}
      {state.winner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in">
          <div className="text-center p-8 bg-gray-800 rounded-3xl border-2 border-yellow-500 shadow-2xl max-w-sm mx-4">
             <div className="text-6xl mb-4">{state.winner.id === humanPlayer.id ? '🏆' : '😢'}</div>
             <h2 className="text-4xl font-black text-white mb-2">{state.winner.name} {t('wins')}</h2>
             <button 
               onClick={() => socket.emit({ type: 'RESTART', payload: null })}
               disabled={humanPlayer.isReady}
               className={`mt-6 font-bold px-8 py-3 rounded-full transition shadow-lg
                  ${humanPlayer.isReady 
                      ? 'bg-green-600 text-white cursor-default' 
                      : 'bg-yellow-400 text-black hover:bg-yellow-300 hover:scale-105 active:scale-95'}
               `}
             >
               {humanPlayer.isReady ? t('waitingOthers') : t('playAgain')}
             </button>
             <div className="text-gray-400 text-sm mt-4 font-mono">
                {state.players.filter(p => p.isReady).length} / {state.players.length} {t('playersReady', [])}
             </div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {state.notification && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 bg-white/10 backdrop-blur-md px-6 py-2 rounded-full border border-white/20 text-white font-bold animate-pulse">
           {typeof state.notification === 'object' && 'en' in state.notification 
              ? state.notification[lang as 'en' | 'zh'] || state.notification.en 
              : state.notification}
        </div>
      )}

      {/* Opponents */}
      <Opponents 
        players={state.players} 
        currentPlayerId={humanPlayer.id} 
        activePlayerId={state.players[state.currentPlayerIndex].id}
        reactions={reactions}
      />
      
      {/* Catch UNO Button Overlay (For opponents) */}
      {state.players.map(p => { 
          if(p.id !== socket.id && p.hand.length === 1 && !p.saidUno) {
              return (
                  <button 
                    key={`catch-${p.id}`}
                    onClick={() => {
                        socket.emit({ type: 'CATCH_UNO', payload: { playerId: socket.id, targetId: p.id } });
                        playSound('notify');
                    }}
                    className="fixed z-50 bg-red-600 text-white font-black px-6 py-3 rounded-full shadow-2xl animate-bounce hover:bg-red-500 border-4 border-white"
                    style={{ top: '20%', right: '20%' }} // Simplified positioning
                  >
                     {t('catchUno')} {p.name}!
                  </button>
              )
          }
          return null;
      })}
      
      {/* UNO Shout Button (For self) */}
      <div className="fixed bottom-32 right-8 z-40"> 
         <button
            onClick={() => {
                socket.emit({ type: 'SAY_UNO', payload: { playerId: socket.id } });
                playSound('uno');
            }}
            disabled={humanPlayer.hand.length > 2 || humanPlayer.saidUno}
            className={`w-24 h-24 rounded-full border-4 border-white font-black text-2xl shadow-xl transition-transform active:scale-90 flex flex-col items-center justify-center leading-none
                ${humanPlayer.saidUno ? 'bg-green-500' : 'bg-red-500 hover:bg-red-400 animate-pulse'}
                ${humanPlayer.hand.length > 2 ? 'opacity-50 grayscale cursor-not-allowed' : ''}
            `}
         >
             <span>{t('uno')}</span>
             {humanPlayer.saidUno && <span className="text-xs">{t('said')}</span>}
         </button>
      </div>
      
      {/* Pass Turn Button (If Drew and deciding) */}
      {isMyTurn && state.turnState === 'DRAWN' && (
           <div className="fixed bottom-40 left-1/2 -translate-x-1/2 z-50">
               <button 
                 onClick={() => {
                     socket.emit({ type: 'PASS_TURN', payload: { playerId: socket.id } });
                     playSound('notify');
                 }}
                 className="bg-gray-700 text-white px-8 py-2 rounded-full font-bold border-2 border-gray-500 hover:bg-gray-600 shadow-lg"
               >
                 {t('passTurn')}
               </button>
           </div>
      )}

      {/* Table (Discard & Draw) */}
      <Table 
        topCard={topCard} 
        currentColor={state.currentColor}
        direction={state.direction}
        deckCount={deckCount}
        onDraw={handleDraw}
        isCurrentTurn={isMyTurn}
      />

      {/* Human Hand */}
      <PlayerHand 
        player={humanPlayer} 
        isCurrentTurn={isMyTurn} 
        onPlayCard={handleHumanPlay}
        validateMove={(card) => isValidMove(card, topCard, state.currentColor)}
        reaction={reactions[humanPlayer.id]}
      />

      {/* Emoji Picker */}
      <div className="fixed bottom-8 right-8 z-50 flex flex-col-reverse items-end gap-2">
         <button 
           onClick={() => setShowEmojiPicker(!showEmojiPicker)}
           className="bg-gray-800 text-2xl p-3 rounded-full border border-gray-600 shadow-xl hover:bg-gray-700 active:scale-95 transition-all"
         >
           😀
         </button>
         
         {showEmojiPicker && (
            <div className="bg-gray-800 p-2 rounded-xl border border-gray-600 shadow-xl grid grid-cols-4 gap-2 mb-2 animate-in slide-in-from-bottom-4">
              {EMOJIS.map(emoji => (
                <button 
                  key={emoji}
                  onClick={() => {
                    socket.sendEmoji(emoji);
                    setShowEmojiPicker(false);
                  }}
                  className="text-2xl hover:bg-gray-700 p-2 rounded cursor-pointer transition-colors"
                >
                  {emoji}
                </button>
              ))}
            </div>
         )}
      </div>

      {/* Color Picker Modal */}
      {showColorPicker && <ColorPicker onSelect={handleColorSelect} />}

      {/* Room Info */}
      <div className="fixed top-4 left-4 text-white/30 font-mono text-sm flex gap-4">
        <span>{t('room')}: {state.roomId}</span>
        <span className="text-green-400">● {t('live')}</span>
      </div>
    </div>
  );
}

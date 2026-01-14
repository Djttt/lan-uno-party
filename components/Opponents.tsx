import React from 'react';
import { Player } from '../types';
import { Card } from './Card';
import { useLanguage } from '../i18n';

interface OpponentsProps {
  players: Player[];
  currentPlayerId: string;
  activePlayerId: string;
  reactions?: Record<string, string>;
}

export const Opponents: React.FC<OpponentsProps> = ({ players, currentPlayerId, activePlayerId, reactions }) => {
  const { t } = useLanguage();
  
  // Arrange others relative to self (Clockwise rotation)
  const selfIndex = players.findIndex(p => p.id === currentPlayerId);
  const others = selfIndex === -1 
    ? players 
    : [...players.slice(selfIndex + 1), ...players.slice(0, selfIndex)];
    
  const count = others.length;

  const getPositionConfig = (index: number, total: number) => {
    // Returns { pos: tailwind classes, isSide: boolean (for flex-col vs row) }
    
    // 1 Opponent: Top Center
    if (total === 1) return { pos: "top-4 left-1/2 -translate-x-1/2", isSide: false };
    
    // 2 Opponents: Top Left, Top Right
    if (total === 2) {
        return index === 0 
            ? { pos: "top-8 left-20", isSide: false }
            : { pos: "top-8 right-20", isSide: false };
    }

    // 3 Opponents: Left, Top, Right
    if (total === 3) {
        if (index === 0) return { pos: "left-4 top-1/2 -translate-y-1/2", isSide: true };
        if (index === 1) return { pos: "top-4 left-1/2 -translate-x-1/2", isSide: false };
        return { pos: "right-4 top-1/2 -translate-y-1/2", isSide: true };
    }

    // 4 Opponents: Left, Top-Left, Top-Right, Right
    if (total === 4) {
        if (index === 0) return { pos: "left-4 top-1/2 -translate-y-1/2", isSide: true };
        if (index === 1) return { pos: "top-8 left-32", isSide: false };
        if (index === 2) return { pos: "top-8 right-32", isSide: false };
        return { pos: "right-4 top-1/2 -translate-y-1/2", isSide: true };
    }

    // 5 Opponents: Left-Low, Left-High, Top, Right-High, Right-Low
    if (total === 5) {
        if (index === 0) return { pos: "left-4 bottom-32", isSide: true };
        if (index === 1) return { pos: "left-8 top-16", isSide: true };
        if (index === 2) return { pos: "top-4 left-1/2 -translate-x-1/2", isSide: false };
        if (index === 3) return { pos: "right-8 top-16", isSide: true };
        return { pos: "right-4 bottom-32", isSide: true };
    }

    // Fallback
    return { pos: "top-4 left-1/2", isSide: false };
  };

  return (
    <>
      {others.map((player, index) => {
        const isActive = player.id === activePlayerId;
        const { pos, isSide } = getPositionConfig(index, count);

        return (
          <div key={player.id} className={`absolute ${pos} flex ${isSide ? 'flex-col' : 'flex-row'} items-center gap-4 transition-all duration-300 ${isActive ? 'opacity-100 scale-110 z-10' : 'opacity-70 scale-100 z-0'}`}>
            
            {/* Avatar */}
            <div className={`relative w-16 h-16 rounded-full border-4 flex items-center justify-center bg-gray-800 text-3xl shadow-lg
              ${isActive ? 'border-yellow-400 ring-4 ring-yellow-400/30' : 'border-gray-600'}
            `}>
              {/* Reaction Emoji */}
              {reactions?.[player.id] && (
                 <div 
                    className="absolute top-1/2 -left-12 -translate-y-1/2 text-5xl drop-shadow-lg z-50 pointer-events-none"
                    style={{ animation: 'emoji-float 3s ease-out forwards' }}
                 >
                   {reactions[player.id]}
                 </div>
              )}

              {player.avatar}
              {player.hand.length === 1 && (
                 <div className="absolute -top-2 -right-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full animate-bounce">
                   {t('uno')}!
                 </div>
              )}
            </div>

            {/* Info */}
            <div className="bg-black/40 backdrop-blur px-3 py-1 rounded-lg text-center">
              <div className="text-white font-bold text-sm truncate max-w-[100px]">{player.name}</div>
              <div className="flex items-center justify-center gap-1 mt-1">
                <div className="w-4 h-6 bg-red-500 rounded-sm border border-white"></div>
                <span className="text-white font-mono">{player.hand.length}</span>
              </div>
            </div>

             {/* Small visual of hand (stacked) */}
            <div className={`flex -space-x-8 ${isSide ? 'flex-col -space-y-10 -space-x-0 mt-2' : ''}`}>
               {player.hand.map((c, i) => (
                  <div key={c.id} style={{ transform: `rotate(${i * 2}deg)`}}>
                    <Card card={c} hidden size="sm" className="shadow-md" />
                  </div>
               ))}
            </div>
            
          </div>
        );
      })}
    </>
  );
};

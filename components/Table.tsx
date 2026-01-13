import React from 'react';
import { Card as CardType, CardColor } from '../types';
import { Card } from './Card';
import { useLanguage } from '../i18n';

interface TableProps {
  topCard: CardType;
  currentColor: CardColor;
  direction: 1 | -1;
  deckCount: number;
  onDraw: () => void;
  isCurrentTurn: boolean;
}

export const Table: React.FC<TableProps> = ({ 
  topCard, 
  currentColor, 
  direction, 
  deckCount,
  onDraw,
  isCurrentTurn
}) => {
  const { t } = useLanguage();
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="relative w-96 h-96 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 flex items-center justify-center pointer-events-auto shadow-2xl">
        
        {/* Direction Indicator */}
        <div className={`absolute inset-0 border-[3px] border-dashed border-white/20 rounded-full transition-transform duration-1000 ${direction === 1 ? 'rotate-0' : '-rotate-180'}`}>
          <div className="absolute top-1/2 -right-4 w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-white">▶</div>
          <div className="absolute top-1/2 -left-4 w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-white rotate-180">▶</div>
        </div>

        {/* Center Content */}
        <div className="flex gap-8 items-center">
          {/* Deck / Draw Pile */}
          <div className="relative group cursor-pointer" onClick={isCurrentTurn ? onDraw : undefined}>
            {Array.from({ length: Math.min(deckCount, 3) }).map((_, i) => (
              <div key={i} className="absolute top-0 left-0 transform" style={{ transform: `translate(${i * 2}px, ${-i * 2}px)` }}>
                 <Card card={topCard} hidden size="md" className="shadow-sm" />
              </div>
            ))}
             <div className="relative transform translate-x-[6px] -translate-y-[6px] hover:-translate-y-4 transition-transform">
                <Card card={topCard} hidden size="md" className="shadow-2xl" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-white font-bold opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-2 rounded">{t('draw')}</span>
                </div>
             </div>
          </div>

          {/* Discard Pile */}
          <div className="relative transform rotate-6 transition-transform hover:rotate-0">
             <Card card={topCard} size="xl" className="shadow-2xl" />
             {/* Current Color Indicator for Wilds */}
             {topCard.color === CardColor.BLACK && (
               <div className={`absolute -top-4 -right-4 w-12 h-12 rounded-full border-4 border-white shadow-lg flex items-center justify-center animate-pulse
                 ${currentColor === CardColor.RED ? 'bg-red-500' : 
                   currentColor === CardColor.BLUE ? 'bg-blue-500' :
                   currentColor === CardColor.GREEN ? 'bg-green-500' : 'bg-yellow-400'
                 }
               `}>
                 <div className="w-full h-full rounded-full opacity-50 bg-white blur-sm"></div>
               </div>
             )}
          </div>
        </div>

      </div>
    </div>
  );
};

import React from 'react';
import { Card as CardType, CardColor, Player } from '../types';
import { Card } from './Card';
import { useLanguage } from '../i18n';

interface PlayerHandProps {
  player: Player;
  isCurrentTurn: boolean;
  onPlayCard: (card: CardType) => void;
  validateMove: (card: CardType) => boolean;
  reaction?: string;
}

export const PlayerHand: React.FC<PlayerHandProps> = ({ 
  player, 
  isCurrentTurn, 
  onPlayCard,
  validateMove,
  reaction
}) => {
  const { t } = useLanguage();

  return (
    <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 flex flex-col items-center justify-end z-20 pointer-events-none">
       {/* Reaction */}
       {reaction && (
          <div 
             className="mb-8 text-6xl drop-shadow-xl z-50 pointer-events-none absolute bottom-full"
             style={{ animation: 'emoji-float 3s ease-out forwards' }}
          >
            {reaction}
          </div>
       )}

       {/* Turn Indicator */}
       {isCurrentTurn && (
         <div className="mb-4 bg-yellow-400 text-yellow-900 px-6 py-2 rounded-full font-bold shadow-lg animate-bounce pointer-events-auto">
           {t('yourTurn')}
         </div>
       )}

      <div className="flex -space-x-8 hover:space-x-1 transition-all duration-300 pointer-events-auto overflow-x-auto max-w-full p-4">
        {player.hand.map((card, index) => {
          const playable = isCurrentTurn && validateMove(card);
          return (
            <div key={card.id} className="relative transition-transform hover:z-50" style={{ zIndex: index }}>
              <Card 
                card={card} 
                playable={playable}
                disabled={!isCurrentTurn}
                onClick={() => playable && onPlayCard(card)}
              />
            </div>
          );
        })}
      </div>
      <div className="h-4" /> {/* Spacer */}
      <div className="pointer-events-auto bg-black/40 backdrop-blur-md text-white px-4 py-1 rounded-t-lg">
        {player.name} {t('you')}
      </div>
    </div>
  );
};

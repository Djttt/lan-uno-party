import React from 'react';
import { Card as CardType, CardColor, CardType as CType } from '../types';

interface CardProps {
  card: CardType;
  onClick?: () => void;
  disabled?: boolean;
  playable?: boolean;
  hidden?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const colorMap = {
  [CardColor.RED]: 'bg-red-500 from-red-500 to-red-600',
  [CardColor.BLUE]: 'bg-blue-500 from-blue-500 to-blue-600',
  [CardColor.GREEN]: 'bg-green-500 from-green-500 to-green-600',
  [CardColor.YELLOW]: 'bg-yellow-400 from-yellow-400 to-yellow-500',
  [CardColor.BLACK]: 'bg-gray-800 from-gray-800 to-gray-900',
};

export const Card: React.FC<CardProps> = ({ 
  card, 
  onClick, 
  disabled, 
  playable, 
  hidden, 
  size = 'md',
  className = ''
}) => {
  if (hidden) {
    // Back of card
    const sizeClass = size === 'sm' ? 'w-10 h-14' : size === 'md' ? 'w-20 h-28' : 'w-32 h-44';
    return (
      <div 
        className={`${sizeClass} rounded-lg bg-gray-900 border-2 border-white shadow-xl flex items-center justify-center relative overflow-hidden ${className}`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-black opacity-90" />
        <div className="w-full h-full bg-red-600 rounded-full scale-[1.5] rotate-45 opacity-20" />
        <span className="font-bold text-white text-xl z-10 italic">UNO</span>
      </div>
    );
  }

  const baseColor = colorMap[card.color];
  const sizeClasses = {
    sm: 'w-12 h-16 text-xs',
    md: 'w-24 h-36 text-2xl',
    lg: 'w-32 h-48 text-4xl',
    xl: 'w-40 h-56 text-5xl'
  };

  const getCardContent = () => {
    switch (card.type) {
      case CType.SKIP: return '🚫';
      case CType.REVERSE: return '🔁';
      case CType.DRAW_TWO: return '+2';
      case CType.WILD: return '🌈';
      case CType.WILD_DRAW_FOUR: return '+4';
      default: return card.value;
    }
  };

  const content = getCardContent();
  const isAction = typeof content === 'string' && content.length > 1;

  return (
    <div
      onClick={!disabled ? onClick : undefined}
      className={`
        ${sizeClasses[size]} 
        ${baseColor} 
        bg-gradient-to-br shadow-lg rounded-xl select-none
        flex items-center justify-center relative overflow-hidden border-4 border-white
        transition-all duration-200 transform
        ${playable && !disabled ? 'hover:-translate-y-4 hover:shadow-2xl hover:scale-105 cursor-pointer ring-4 ring-yellow-300 ring-opacity-70' : ''}
        ${disabled ? 'cursor-not-allowed grayscale-[0.2]' : ''}
        ${className}
      `}
    >
      {/* Center Oval */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[85%] h-[60%] bg-white rounded-[100%] -rotate-45 shadow-inner flex items-center justify-center">
             <span className={`font-black tracking-tighter drop-shadow-sm ${isAction ? 'text-4xl' : 'text-5xl'} ${card.color === CardColor.BLACK ? 'text-gray-900' : `text-${card.color.toLowerCase()}-600`}`} 
               style={{ color: card.color === CardColor.BLACK ? '#1a202c' : undefined }}>
              {content}
             </span>
        </div>
      </div>

      {/* Corner Numbers */}
      <div className="absolute top-1 left-2 text-white font-bold drop-shadow-md text-sm">{content}</div>
      <div className="absolute bottom-1 right-2 text-white font-bold drop-shadow-md text-sm rotate-180">{content}</div>
    </div>
  );
};

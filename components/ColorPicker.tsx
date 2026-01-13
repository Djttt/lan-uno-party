import React from 'react';
import { CardColor } from '../types';
import { useLanguage } from '../i18n';

interface ColorPickerProps {
  onSelect: (color: CardColor) => void;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({ onSelect }) => {
  const { t } = useLanguage();
  const colors = [
    { c: CardColor.RED, bg: 'bg-red-500 hover:bg-red-400' },
    { c: CardColor.BLUE, bg: 'bg-blue-500 hover:bg-blue-400' },
    { c: CardColor.GREEN, bg: 'bg-green-500 hover:bg-green-400' },
    { c: CardColor.YELLOW, bg: 'bg-yellow-400 hover:bg-yellow-300' },
  ];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in duration-200">
      <div className="bg-white p-6 rounded-2xl shadow-2xl text-center">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">{t('chooseColor')}</h2>
        <div className="grid grid-cols-2 gap-4">
          {colors.map(({ c, bg }) => (
            <button
              key={c}
              onClick={() => onSelect(c)}
              className={`${bg} w-24 h-24 rounded-xl shadow-lg transform transition hover:scale-105 active:scale-95`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

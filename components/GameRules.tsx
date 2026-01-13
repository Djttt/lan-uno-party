import React from 'react';
import { useLanguage } from '../i18n';

interface GameRulesProps {
  onClose: () => void;
}

export const GameRules: React.FC<GameRulesProps> = ({ onClose }) => {
  const { lang, t } = useLanguage();

  const isZh = lang === 'zh';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-gray-800 w-full max-w-2xl max-h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden m-4">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900">
          <h2 className="text-2xl font-black text-gray-800 dark:text-gray-100">
            {isZh ? '游戏规则' : 'Game Rules'}
          </h2>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto text-gray-700 dark:text-gray-300 space-y-6">
          
          <section>
            <h3 className="text-xl font-bold mb-2 text-blue-600 dark:text-blue-400">
              {isZh ? '1. 基本目标' : '1. Objective'}
            </h3>
            <p>
              {isZh 
                ? '第一个出完手中所有牌的玩家获胜。' 
                : 'Be the first player to get rid of all your cards.'}
            </p>
          </section>

          <section>
            <h3 className="text-xl font-bold mb-2 text-green-600 dark:text-green-400">
              {isZh ? '2. 出牌规则' : '2. Gameplay'}
            </h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                {isZh 
                  ? '出牌必须与上一张牌的 颜色 或 数字/符号 相同。' 
                  : 'Play a card that matches the top card on the discard pile by COLOR or NUMBER/SYMBOL.'}
              </li>
              <li>
                {isZh 
                  ? '万能牌 (黑色) 可以随时打出，并指定下一轮的颜色。' 
                  : 'Wild cards (Black) can be played anytime to change the color.'}
              </li>
              <li>
                {isZh 
                  ? '如果没有牌可出，你必须抽一张牌。如果抽到的牌能出，可以直接打出；否则轮到下一位。' 
                  : 'If you have no matching card, you must DRAW one. If the drawn card is playable, you can play it immediately; otherwise, your turn ends.'}
              </li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold mb-2 text-red-600 dark:text-red-400">
              {isZh ? '3. 特殊牌与连击' : '3. Special Cards & Stacking'}
            </h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>+2 / +4:</strong> 
                {isZh 
                  ? ' 下家必须抽对应数量的牌并跳过回合。' 
                  : ' Next player draws cards and loses their turn.'}
              </li>
              <li>
                <strong>{isZh ? '叠加规则 (Stacking):' : 'Stacking Rule:'}</strong> 
                {isZh
                  ? ' 如果上家打出 +2，你可以打出另一张 +2 进行叠加，此时下家需要抽 4 张！(+4 同理，但 +2 不能叠在 +4 上)。'
                  : ' If a +2 is played, you can play another +2 to stack the penalty. The next player must draw the total! (+4 can also stack on +4).'}
              </li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold mb-2 text-yellow-600 dark:text-yellow-400">
              {isZh ? '4. UNO 喊叫机制' : '4. UNO Shout'}
            </h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                {isZh
                  ? '当你只剩 1 张牌时，必须喊 "UNO"！'
                  : 'When you have only 1 card left, you MUST shout "UNO"!'}
              </li>
              <li>
                {isZh
                  ? '点击屏幕上的 UNO 按钮来喊出。'
                  : 'Click the UNO button on screen to shout.'}
              </li>
              <li>
                <strong>{isZh ? '捉人 (Catch):' : 'Catch:'}</strong>
                {isZh
                  ? ' 如果有人只剩一张牌却忘了喊，其他玩家可以点击红色的 “Catch!” 按钮。被捉住的玩家将惩罚抽 2 张牌！'
                  : ' If someone has 1 card but forgot to shout, others can click the red "Catch!" button. The offender draws 2 penalty cards!'}
              </li>
            </ul>
          </section>

          <section>
            <h3 className="text-xl font-bold mb-2 text-purple-600 dark:text-purple-400">
              {isZh ? '5. 超时' : '5. Timeouts'}
            </h3>
            <p>
               {isZh
                 ? '每个回合限制 15 秒。超时后系统将自动为你出牌或抽牌。'
                 : 'Each turn has a 15-second limit. If you timeout, the system will auto-play or draw for you.'}
            </p>
          </section>

        </div>
        
        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-center">
          <button 
             onClick={onClose}
             className="bg-blue-600 text-white px-8 py-2 rounded-full font-bold hover:bg-blue-500 shadow-lg transition-transform active:scale-95"
          >
            {isZh ? '我明白了' : 'Got it!'}
          </button>
        </div>
      </div>
    </div>
  );
};

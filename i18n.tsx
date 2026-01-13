import React, { createContext, useContext, useState } from 'react';

export const translations = {
  en: {
    appTitle: "LAN UNO",
    appSubtitle: "Local Multiplayer Experience",
    createRoom: "Create Room",
    joinRoom: "Join Room",
    enterNickname: "Enter your nickname...",
    nickname: "Nickname",
    roomId: "Room ID",
    enterRoomId: "e.g. A1B2C3",
    back: "Back",
    roomLobby: "Room Lobby",
    waitingForPlayers: "WAITING FOR PLAYERS",
    room: "ROOM",
    emptySlot: "Empty Slot",
    ready: "READY",
    notReady: "NOT READY",
    readyUp: "READY UP",
    youAreReady: "You are Ready! Waiting for host...",
    startGame: "START GAME",
    shareRoomId: "Share Room ID:",
    waitingGameState: "Waiting for game state...",
    hostNote: "* This device will act as the Game Server",
    wifiNote: "* Ensure you are on the same Wi-Fi network",
    yourTurn: "YOUR TURN",
    you: "(You)",
    botClickToRemove: "BOT (Click to Remove)",
    player: "PLAYER",
    chooseColor: "Choose a Color",
    wins: "Wins!",
    playAgain: "Play Again",
    waitingOthers: "Waiting for others...",
    playersReady: "Players Ready",
    catchUno: "Catch!",
    passTurn: "Pass Turn",
    sayUno: "UNO!",
    caught: "caught",
    uno: "UNO",
    said: "SAID!",
    live: "Live",
    catchSuccess: "caught",
    draw: "DRAW",
    rules: "Rules"
  },
  zh: {
    appTitle: "局域网 UNO",
    appSubtitle: "本地多人联机体验",
    createRoom: "创建房间",
    joinRoom: "加入房间",
    enterNickname: "输入你的昵称...",
    nickname: "昵称",
    roomId: "房间号",
    enterRoomId: "例如：A1B2C3",
    back: "返回",
    roomLobby: "游戏大厅",
    waitingForPlayers: "等待玩家加入",
    room: "房间",
    emptySlot: "空位",
    ready: "已准备",
    notReady: "未准备",
    readyUp: "准备",
    youAreReady: "已准备！等待房主开始...",
    startGame: "开始游戏",
    shareRoomId: "分享房间号：",
    waitingGameState: "等待游戏数据...",
    hostNote: "* 此设备将作为游戏服务器",
    wifiNote: "* 请确保连接同一 Wi-Fi 网络",
    yourTurn: "你的回合",
    you: "(你)",
    botClickToRemove: "机器人 (点击移除)",
    player: "玩家",
    chooseColor: "选择颜色",
    wins: "获胜！",
    playAgain: "再来一局",
    waitingOthers: "等待其他人...",
    playersReady: "人已准备",
    catchUno: "捉住！",
    passTurn: "跳过回合",
    sayUno: "UNO！",
    caught: "捉到了",
    uno: "UNO",
    said: "已喊!",
    live: "在线",
    catchSuccess: "捉住了",
    draw: "抽牌",
    rules: "游戏规则"
  }
};

export type Language = 'en' | 'zh';

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: keyof typeof translations['en'], args?: any[]) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [lang, setLang] = useState<Language>('zh');

  const t = (key: keyof typeof translations['en'], args?: any[]) => {
    let str = (translations[lang] as any)[key] || translations['en'][key] || key;
    if (args) {
        args.forEach((arg) => {
            str = str.replace(`%s`, String(arg));
        });
    }
    return str;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
};

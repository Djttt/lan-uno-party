export enum CardColor {
  RED = 'RED',
  BLUE = 'BLUE',
  GREEN = 'GREEN',
  YELLOW = 'YELLOW',
  BLACK = 'BLACK', // For Wild cards
}

export enum CardType {
  NUMBER = 'NUMBER',
  SKIP = 'SKIP',
  REVERSE = 'REVERSE',
  DRAW_TWO = 'DRAW_TWO',
  WILD = 'WILD',
  WILD_DRAW_FOUR = 'WILD_DRAW_FOUR',
}

export interface Card {
  id: string;
  color: CardColor;
  type: CardType;
  value?: number; // 0-9
}

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  isBot: boolean;
  avatar: string;
  isHost?: boolean;
  isReady?: boolean;
  saidUno?: boolean;
}

export enum GameStatus {
  LOBBY = 'LOBBY',
  WAITING = 'WAITING', // New state for waiting room
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
}

export interface GameState {
  status: GameStatus;
  roomId: string;
  players: Player[];
  currentPlayerIndex: number;
  direction: 1 | -1; // 1 for clockwise, -1 for counter-clockwise
  deck: Card[];
  discardPile: Card[];
  currentColor: CardColor; // Active color (handles Wild changes)
  winner: Player | null;
  notification: { en: string; zh: string } | null;
  drawStack: number; 
  turnState?: 'NORMAL' | 'DRAWN';
}

export type GameAction =
  | { type: 'CREATE_ROOM'; payload: { roomId: string; playerName: string } }
  | { type: 'JOIN_GAME'; payload: { ip: string; port: string; playerName: string } }
  | { type: 'ADD_BOT'; payload: null }
  | { type: 'REMOVE_BOT'; payload: { botId: string } }
  | { type: 'START_GAME'; payload: null }
  | { type: 'PLAY_CARD'; payload: { playerId: string; cardId: string; chosenColor?: CardColor } }
  | { type: 'DRAW_CARD'; payload: { playerId: string } }
  | { type: 'PASS_TURN'; payload: { playerId: string } }
  | { type: 'SAY_UNO'; payload: { playerId: string } }
  | { type: 'CATCH_UNO'; payload: { playerId: string; targetId: string } }
  | { type: 'BOT_MOVE'; payload: null }
  | { type: 'RESTART'; payload: null }
  | { type: 'PLAYER_READY'; payload: { roomId: string } };

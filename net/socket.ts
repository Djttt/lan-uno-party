import { io, Socket } from 'socket.io-client';
import { GameAction, GameState } from '../types';
import { initialState } from '../game/reducer';

type Listener = (state: GameState) => void;

class GameSocketService {
  private socket: Socket;
  private state: GameState = initialState;
  private listeners: Set<Listener> = new Set();
  public id: string = '';

  constructor() {
    // Determine URL based on environment or user entry
    const hostname = window.location.hostname;
    // If running in a codespace or special environment, might need adjustment.
    // Assuming development on port 3000/3002 and server on 5500.
    const serverUrl = `http://${hostname}:5500`;

    console.log(`Connecting to Game Server at: ${serverUrl}`);

    this.socket = io(serverUrl, {
        autoConnect: false,
        transports: ['websocket', 'polling'], // Allow upgrading
    });

    this.socket.on('connect', () => {
        console.log('Connected to server', this.socket.id);
        this.id = this.socket.id || '';
    });

    this.socket.on('room_created', (data: { roomId: string, playerId: string }) => {
        console.log('Room created:', data);
    });
    
    this.socket.on('game_state_update', (newState: any) => {
        console.log('State updated:', newState);
        this.state = newState;
        this.broadcastState();
    });
    
    this.socket.on('error', (err: any) => {
        console.error('Socket Error:', err);
    });
  }

  connect() {
      if (!this.socket.connected) {
          this.socket.connect();
      }
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(action: GameAction) {
    if (!this.socket.connected) this.connect();

    console.log('Emitting action:', action);

    switch (action.type) {
        case 'CREATE_ROOM':
            this.socket.emit('create_room', { 
                playerName: action.payload.playerName,
                avatar: '😎'
            });
            break;
        case 'JOIN_GAME':
             // Treat ip as roomId
             this.socket.emit('join_game', {
                 roomId: action.payload.ip, 
                 playerName: action.payload.playerName
             });
             break;
        case 'PLAYER_READY':
             this.socket.emit('player_ready', { roomId: action.payload.roomId });
             break;
        case 'START_GAME':
             this.socket.emit('start_game', { roomId: this.state.roomId });
             break;
        case 'PLAY_CARD':
             this.socket.emit('play_card', { ...action.payload, roomId: this.state.roomId });
             break;
        case 'DRAW_CARD':
              this.socket.emit('draw_card', { ...action.payload, roomId: this.state.roomId });
              break;
        case 'PASS_TURN':
              this.socket.emit('pass_turn', { ...action.payload, roomId: this.state.roomId });
              break;
        case 'SAY_UNO':
              this.socket.emit('say_uno', { ...action.payload, roomId: this.state.roomId });
              break;
        case 'CATCH_UNO':
              this.socket.emit('catch_uno', { ...action.payload, roomId: this.state.roomId });
              break;
        case 'RESTART':
              this.socket.emit('player_ready', { roomId: this.state.roomId });
              break;
    }
  }

  sendEmoji(emoji: string) {
    if (!this.state.roomId) return;
    this.socket.emit('send_emoji', {
      roomId: this.state.roomId,
      playerId: this.id,
      emoji
    });
  }

  onEmoji(callback: (data: { playerId: string, emoji: string }) => void) {
    this.socket.on('emoji_reaction', callback);
    return () => {
      this.socket.off('emoji_reaction', callback);
    };
  }

  private broadcastState() {
    this.listeners.forEach(l => l(this.state));
  }
}

export const socket = new GameSocketService();

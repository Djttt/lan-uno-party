import { GameState, GameAction, GameStatus, CardColor, CardType, Player } from '../types';
import { generateDeck, isValidMove, shuffleDeck } from './utils';

const INITIAL_HAND_SIZE = 7;

// Helper to handle turn progression
const getNextPlayerIndex = (current: number, direction: number, total: number) => {
  return (current + direction + total) % total;
};

// Helper for random bot names
const getBotName = (index: number) => {
  const names = ['Chaos Bot', 'Speedy', 'Tactician', 'Glitch', 'UnoMaster', 'BeepBoop'];
  return names[index % names.length];
};

const getBotAvatar = (index: number) => {
  const avatars = ['🤖', '⚡', '🧠', '👾', '👽', '🤠'];
  return avatars[index % avatars.length];
};

export const initialState: GameState = {
  status: GameStatus.LOBBY,
  roomId: '',
  players: [],
  currentPlayerIndex: 0,
  direction: 1,
  deck: [],
  discardPile: [],
  currentColor: CardColor.BLACK,
  winner: null,
  notification: null,
  drawStack: 0,
};

export const gameReducer = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'CREATE_ROOM': 
    case 'JOIN_GAME': {
      // Initialize Waiting Room
      const roomId = action.type === 'CREATE_ROOM' 
        ? action.payload.roomId 
        : `${action.payload.ip}:${action.payload.port}`;

      const humanPlayer: Player = { 
        id: 'p1', 
        name: action.payload.playerName || 'Player 1', 
        hand: [], 
        isBot: false, 
        avatar: '😎' 
      };

      return {
        ...state,
        status: GameStatus.WAITING,
        roomId: roomId,
        players: [humanPlayer],
        deck: [],
        discardPile: [],
        winner: null,
        notification: action.type === 'JOIN_GAME' ? `Connected to ${roomId}` : 'Room Created! Waiting for players...',
      };
    }

    case 'ADD_BOT': {
      if (state.status !== GameStatus.WAITING) return state;
      if (state.players.length >= 4) return { ...state, notification: "Room is full!" };

      const botIndex = state.players.filter(p => p.isBot).length;
      const newBot: Player = {
        id: `bot-${crypto.randomUUID().slice(0, 4)}`,
        name: getBotName(botIndex),
        hand: [],
        isBot: true,
        avatar: getBotAvatar(botIndex)
      };

      return {
        ...state,
        players: [...state.players, newBot],
        notification: `${newBot.name} added!`
      };
    }

    case 'REMOVE_BOT': {
      if (state.status !== GameStatus.WAITING) return state;
      const { botId } = action.payload;
      const playerToRemove = state.players.find(p => p.id === botId);
      
      if (!playerToRemove || !playerToRemove.isBot) {
         return state;
      }

      return {
        ...state,
        players: state.players.filter(p => p.id !== botId),
        notification: `${playerToRemove.name} removed.`
      };
    }

    case 'START_GAME': {
      if (state.status !== GameStatus.WAITING) return state;
      if (state.players.length < 2) return { ...state, notification: "Need at least 2 players!" };

      const fullDeck = generateDeck();
      
      // Deal cards to existing players
      const newPlayers = state.players.map(p => ({
        ...p,
        hand: fullDeck.splice(0, INITIAL_HAND_SIZE)
      }));

      // Start discard pile
      let startCard = fullDeck.pop()!;
      while (startCard.color === CardColor.BLACK) {
        fullDeck.unshift(startCard);
        startCard = fullDeck.pop()!;
      }

      return {
        ...state,
        status: GameStatus.PLAYING,
        players: newPlayers,
        deck: fullDeck,
        discardPile: [startCard],
        currentColor: startCard.color,
        currentPlayerIndex: 0,
        direction: 1,
        winner: null,
        notification: 'Game Started! Good Luck!',
      };
    }

    case 'PLAY_CARD': {
      const { playerId, cardId, chosenColor } = action.payload;
      const playerIndex = state.players.findIndex(p => p.id === playerId);
      if (playerIndex === -1) return state;
      
      const player = state.players[playerIndex];
      const cardIndex = player.hand.findIndex(c => c.id === cardId);
      if (cardIndex === -1) return state;

      const card = player.hand[cardIndex];

      // Security check (server-side validation simulation)
      if (playerIndex !== state.currentPlayerIndex) return state;
      
      const topCard = state.discardPile[state.discardPile.length - 1];
      if (!isValidMove(card, topCard, state.currentColor)) {
        return { ...state, notification: "Invalid Move!" };
      }

      // Execute Move
      const newHand = [...player.hand];
      newHand.splice(cardIndex, 1);
      
      const newPlayers = [...state.players];
      newPlayers[playerIndex] = { ...player, hand: newHand };

      // Check Win
      if (newHand.length === 0) {
        return {
          ...state,
          players: newPlayers,
          discardPile: [...state.discardPile, card],
          currentColor: chosenColor || card.color,
          status: GameStatus.GAME_OVER,
          winner: player,
          notification: `${player.name} WINS!`,
        };
      }

      // Special Card Effects
      let nextIndex = state.currentPlayerIndex;
      let nextDirection = state.direction;
      let drawPenalty = 0;
      let notification = null;

      // Update Direction first
      if (card.type === CardType.REVERSE) {
        if (state.players.length === 2) {
          notification = "Reverse! (Skipped)";
        } else {
          nextDirection = (state.direction * -1) as 1 | -1;
          notification = "Reversing Direction!";
        }
      }

      // Determine next player based on card type and current/new direction
      if (card.type === CardType.SKIP || (card.type === CardType.REVERSE && state.players.length === 2)) {
        // Skip next player
        let temp = getNextPlayerIndex(state.currentPlayerIndex, nextDirection, state.players.length);
        nextIndex = getNextPlayerIndex(temp, nextDirection, state.players.length);
        if (card.type === CardType.SKIP) notification = "Skipped!";
      } else if (card.type === CardType.DRAW_TWO) {
         drawPenalty = 2;
         notification = "+2 Attack!";
         nextIndex = getNextPlayerIndex(state.currentPlayerIndex, nextDirection, state.players.length);
      } else if (card.type === CardType.WILD_DRAW_FOUR) {
         drawPenalty = 4;
         notification = "+4 Wild Attack!";
         nextIndex = getNextPlayerIndex(state.currentPlayerIndex, nextDirection, state.players.length);
      } else {
        // Normal turn progression (Number, Wild, Reverse with >2 players)
         nextIndex = getNextPlayerIndex(state.currentPlayerIndex, nextDirection, state.players.length);
      }

      // Apply Draw Penalties to the *Next* Player immediately (Simplified)
      if (drawPenalty > 0) {
        const victimIndex = nextIndex; // The player who would have played next
        // Actually, logic is: Current played card -> Next player draws -> Next player loses turn
        // So we give cards to victimIndex
        const victim = newPlayers[victimIndex];
        const cardsToDraw = [];
        let currentDeck = [...state.deck];
        let currentDiscard = [...state.discardPile, card];

        // Refill deck if needed
        for(let i=0; i<drawPenalty; i++) {
           if (currentDeck.length === 0) {
             const top = currentDiscard.pop();
             currentDeck = shuffleDeck(currentDiscard);
             currentDiscard = [top!];
           }
           if (currentDeck.length > 0) cardsToDraw.push(currentDeck.pop()!);
        }

        newPlayers[victimIndex] = { ...victim, hand: [...victim.hand, ...cardsToDraw] };
        
        // Skip the victim's turn
        nextIndex = getNextPlayerIndex(victimIndex, nextDirection, state.players.length);
        
        return {
          ...state,
          players: newPlayers,
          deck: currentDeck,
          discardPile: currentDiscard,
          currentPlayerIndex: nextIndex,
          direction: nextDirection,
          currentColor: chosenColor || card.color,
          notification: `${notification} ${victim.name} drew ${drawPenalty}!`,
        };
      }

      return {
        ...state,
        players: newPlayers,
        discardPile: [...state.discardPile, card],
        currentPlayerIndex: nextIndex,
        direction: nextDirection,
        currentColor: chosenColor || card.color,
        notification: notification || null,
      };
    }

    case 'DRAW_CARD': {
      // Player draws a card voluntarily (or forced if no move)
      const { playerId } = action.payload;
      const playerIndex = state.players.findIndex(p => p.id === playerId);
      if (playerIndex !== state.currentPlayerIndex) return state;

      let currentDeck = [...state.deck];
      let currentDiscard = [...state.discardPile];

      if (currentDeck.length === 0) {
        if (currentDiscard.length <= 1) return { ...state, notification: "Deck Empty!" }; // Should rarely happen
        const top = currentDiscard.pop()!;
        currentDeck = shuffleDeck(currentDiscard);
        currentDiscard = [top];
      }

      const drawnCard = currentDeck.pop()!;
      const newPlayers = [...state.players];
      newPlayers[playerIndex] = { 
        ...newPlayers[playerIndex], 
        hand: [...newPlayers[playerIndex].hand, drawnCard] 
      };

      // In simplified rules, turn passes after drawing
      const nextIndex = getNextPlayerIndex(state.currentPlayerIndex, state.direction, state.players.length);

      return {
        ...state,
        players: newPlayers,
        deck: currentDeck,
        discardPile: currentDiscard,
        currentPlayerIndex: nextIndex,
        notification: `${newPlayers[playerIndex].name} drew a card.`,
      };
    }
    
    case 'RESTART':
      return { ...initialState };

    default:
      return state;
  }
};

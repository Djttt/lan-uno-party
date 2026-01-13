import { Card, CardColor, CardType } from '../types';

export const generateDeck = (): Card[] => {
  const deck: Card[] = [];
  const colors = [CardColor.RED, CardColor.BLUE, CardColor.GREEN, CardColor.YELLOW];

  colors.forEach((color) => {
    // 1 Zero
    deck.push({ id: crypto.randomUUID(), color, type: CardType.NUMBER, value: 0 });

    // 2 of each 1-9
    for (let i = 1; i <= 9; i++) {
      deck.push({ id: crypto.randomUUID(), color, type: CardType.NUMBER, value: i });
      deck.push({ id: crypto.randomUUID(), color, type: CardType.NUMBER, value: i });
    }

    // 2 Skips, 2 Reverses, 2 Draw Twos
    for (let i = 0; i < 2; i++) {
      deck.push({ id: crypto.randomUUID(), color, type: CardType.SKIP });
      deck.push({ id: crypto.randomUUID(), color, type: CardType.REVERSE });
      deck.push({ id: crypto.randomUUID(), color, type: CardType.DRAW_TWO });
    }
  });

  // 4 Wilds, 4 Wild Draw Fours
  for (let i = 0; i < 4; i++) {
    deck.push({ id: crypto.randomUUID(), color: CardColor.BLACK, type: CardType.WILD });
    deck.push({ id: crypto.randomUUID(), color: CardColor.BLACK, type: CardType.WILD_DRAW_FOUR });
  }

  return shuffleDeck(deck);
};

export const shuffleDeck = (deck: Card[]): Card[] => {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
};

export const isValidMove = (card: Card, topCard: Card, currentColor: CardColor): boolean => {
  // Wild cards are always playable
  if (card.color === CardColor.BLACK) return true;

  // Match color
  if (card.color === currentColor) return true;

  // Match value/symbol
  if (card.type === topCard.type) {
    if (card.type === CardType.NUMBER) {
      return card.value === topCard.value;
    }
    return true; // Skip matches Skip, etc.
  }

  return false;
};

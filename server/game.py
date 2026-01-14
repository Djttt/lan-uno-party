import random
import enum

class CardColor(enum.Enum):
    RED = 'RED'
    BLUE = 'BLUE'
    GREEN = 'GREEN'
    YELLOW = 'YELLOW'
    BLACK = 'BLACK'

class CardType(enum.Enum):
    NUMBER = 'NUMBER'
    SKIP = 'SKIP'
    REVERSE = 'REVERSE'
    DRAW_TWO = 'DRAW_TWO'
    WILD = 'WILD'
    WILD_DRAW_FOUR = 'WILD_DRAW_FOUR'

class Card:
    def __init__(self, color, type, value=None, id=None):
        self.id = id or f"{color}-{type}-{value}-{random.randint(0, 100000)}"
        self.color = color
        self.type = type
        self.value = value
    
    def to_dict(self):
        return {
            'id': self.id,
            'color': self.color.value,
            'type': self.type.value,
            'value': self.value
        }

class Player:
    def __init__(self, id, name, avatar, is_bot=False, is_host=False):
        self.id = id
        self.name = name
        self.avatar = avatar
        self.hand = []
        self.is_bot = is_bot
        self.is_host = is_host
        self.is_ready = False
        self.said_uno = False # Track if player said UNO
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'avatar': self.avatar,
            'hand': [c.to_dict() for c in self.hand],
            'isBot': self.is_bot,
            'isHost': self.is_host,
            'isReady': self.is_ready,
            'saidUno': self.said_uno
        }

class Game:
    def __init__(self, room_id):
        self.room_id = room_id
        self.players = []
        self.status = 'WAITING' 
        self.current_player_index = 0
        self.direction = 1
        self.deck = []
        self.discard_pile = []
        self.current_color = CardColor.BLACK
        self.winner = None
        self.notification = None
        self.draw_stack = 0 # Stacking Counter
        self.turn_state = 'NORMAL' # NORMAL, DRAWN (Player just drew 1 card)

    def card_to_zh(self, card):
        colors = {'RED': '红', 'BLUE': '蓝', 'GREEN': '绿', 'YELLOW': '黄', 'BLACK': ''}
        types = {
            'SKIP': '禁止', 'REVERSE': '反转', 'DRAW_TWO': '+2', 
            'WILD': '变色', 'WILD_DRAW_FOUR': '+4'
        }
        c_val = card.color.value if hasattr(card.color, 'value') else card.color
        t_val = card.type.value if hasattr(card.type, 'value') else card.type
        
        c_str = colors.get(c_val, c_val)
        if t_val == 'NUMBER':
            return f"{c_str}{card.value}"
        
        t_str = types.get(t_val, t_val)
        return f"{c_str}{t_str}"

    def add_player(self, player):
        self.players.append(player)
    
    def get_player(self, sid):
        for p in self.players:
            if p.id == sid:
                return p
        return None

    def set_player_ready(self, sid):
        p = self.get_player(sid)
        if p:
            p.is_ready = True
    
    def set_uno_status(self, sid, status):
        p = self.get_player(sid)
        if p:
            p.said_uno = status
            self.notification = {'en': f"{p.name} shouted UNO!", 'zh': f"{p.name} 喊了 UNO!"} if status else None
            return True
        return False

    def catch_uno_failure(self, catcher_id, target_id):
        catcher = self.get_player(catcher_id)
        target = self.get_player(target_id)
        
        if not target or not catcher:
            return False
            
        # Valid Catch Condition: Target has 1 card and NOT said uno
        if len(target.hand) == 1 and not target.said_uno:
            self.draw_cards(target, 2)
            self.notification = {
                'en': f"{catcher.name} caught {target.name}! (+2 Cards)", 
                'zh': f"{catcher.name} 抓到了 {target.name}! +2张"
            }
            return True
        return False

    def check_all_ready(self):
        if len(self.players) < 2:
            return False
        return all(p.is_ready for p in self.players)

    def generate_deck(self):
        deck = []
        colors = [CardColor.RED, CardColor.BLUE, CardColor.GREEN, CardColor.YELLOW]
        
        for color in colors:
            # 0
            deck.append(Card(color, CardType.NUMBER, 0))
            # 1-9 (two of each)
            for i in range(1, 10):
                deck.append(Card(color, CardType.NUMBER, i))
                deck.append(Card(color, CardType.NUMBER, i))
            # Action cards (two of each)
            for _ in range(2):
                deck.append(Card(color, CardType.SKIP))
                deck.append(Card(color, CardType.REVERSE))
                deck.append(Card(color, CardType.DRAW_TWO))
        
        # Wild cards (4 of each)
        for _ in range(4):
            deck.append(Card(CardColor.BLACK, CardType.WILD))
            deck.append(Card(CardColor.BLACK, CardType.WILD_DRAW_FOUR))
            
        random.shuffle(deck)
        return deck

    def start_game(self):
        if not self.check_all_ready():
            return False
        
        self.deck = self.generate_deck()
        self.status = 'PLAYING'
        self.draw_stack = 0
        self.turn_state = 'NORMAL'
        self.current_player_index = 0
        self.direction = 1
        self.winner = None
        self.notification = {'en': "Game Started!", 'zh': "游戏开始"}
        
        # Reset players
        for player in self.players:
            player.hand = [self.deck.pop() for _ in range(7)]
            player.said_uno = False
            
        # Start discard pile (handle initial logic)
        first_card = self.deck.pop()
        
        # If Wild+4, reshuffle until not
        while first_card.type == CardType.WILD_DRAW_FOUR:
             self.deck.append(first_card)
             random.shuffle(self.deck)
             first_card = self.deck.pop()
             
        self.discard_pile.append(first_card)
        
        # Initial Color
        if first_card.color == CardColor.BLACK:
             # If initial is Wild, Dealer (server?) chooses color? 
             # Or implied RED to start simplicity?
             self.current_color = CardColor.RED
        else:
             self.current_color = first_card.color

        # Initial Effects
        if first_card.type == CardType.DRAW_TWO:
            self.draw_stack = 2
            # P1 must stack or draw. Turn NOT advanced.

        elif first_card.type == CardType.SKIP:
            self.next_turn() # Skip P1
        
        elif first_card.type == CardType.REVERSE:
            self.direction = -1
            if len(self.players) == 2:
                self.next_turn() # Skip P1
            else:
                # Changes direction. Dealer is last. 
                # P_Last goes first?
                # current_player_index is 0. 
                # next_turn() adds direction (-1). 
                # So index becomes -1 (Last player).
                self.current_player_index = len(self.players) - 1

        return True

    def is_valid_move(self, card, top_card, current_color):
        
        # Stacking Logic Override
        if self.draw_stack > 0:
            if card.type == CardType.DRAW_TWO and top_card.type == CardType.DRAW_TWO:
                return True
            if card.type == CardType.WILD_DRAW_FOUR and top_card.type == CardType.WILD_DRAW_FOUR:
                return True
            # Allow +4 on +2? No.
            return False

        if card.color == CardColor.BLACK:
            return True
        if card.color == current_color:
            return True
        if card.type == top_card.type and card.type != CardType.NUMBER: # Match Action
             return True
        if card.type == CardType.NUMBER and card.value == top_card.value: # Match Number
             return True
        if card.color == top_card.color: 
             return True 
        return False

    def next_turn(self):
        total = len(self.players)
        self.current_player_index = (self.current_player_index + self.direction + total) % total
        self.turn_state = 'NORMAL'

    def play_card(self, player_id, card_id, chosen_color=None):
        current_player = self.players[self.current_player_index]
        if current_player.id != player_id:
            return False # Not your turn

        # Find card
        card_index = -1
        card_to_play = None
        for i, c in enumerate(current_player.hand):
            if c.id == card_id:
                card_index = i
                card_to_play = c
                break
        
        if not card_to_play:
            return False

        top_card = self.discard_pile[-1]
        
        if not self.is_valid_move(card_to_play, top_card, self.current_color):
            return False

        # Execute Play
        current_player.hand.pop(card_index)
        self.discard_pile.append(card_to_play)

        # Update Notification
        card_name = ""
        if card_to_play.color == CardColor.BLACK:
             card_name = card_to_play.type.value.replace('_', ' ')
        elif card_to_play.type == CardType.NUMBER:
             card_name = f"{card_to_play.color.value} {card_to_play.value}"
        else:
             card_name = f"{card_to_play.color.value} {card_to_play.type.value}"
             
        card_zh = self.card_to_zh(card_to_play)
        self.notification = {
            'en': f"{current_player.name} played {card_name}",
            'zh': f"{current_player.name} 出牌 {card_zh}"
        }
        
        # Reset UNO status if player has > 1 cards (safe)
        if len(current_player.hand) > 1:
            current_player.said_uno = False

        # Determine next color
        if card_to_play.color == CardColor.BLACK:
            if chosen_color:
                try:
                    self.current_color = CardColor(chosen_color)
                except:
                    self.current_color = CardColor.RED 
            else:
                 self.current_color = CardColor.RED 
        else:
            self.current_color = card_to_play.color

        # --- Effect Logic ---
        
        # Stacking
        if card_to_play.type == CardType.DRAW_TWO:
            self.draw_stack += 2
        elif card_to_play.type == CardType.WILD_DRAW_FOUR:
            self.draw_stack += 4
        
        should_skip_next = False
        
        if card_to_play.type == CardType.SKIP:
            if self.draw_stack == 0: # Skip only active if not stacking? Usually Stack overrides. 
                # If +2 is played, next person must stack or draw. They are NOT skipped immediately.
                # Standard Uno: +2 skips. 
                # Stacking Uno: +2 passes the "bomb" to next.
                # So if +2, we DO NOT skip. Next player starts turn with stack.
                pass
            else:
                pass # Stacking -> No skip, passing responsibility

            if self.draw_stack == 0: # Normal Skip
                 should_skip_next = True
        
        elif card_to_play.type == CardType.REVERSE:
            self.direction *= -1
            if len(self.players) == 2:
                should_skip_next = True

        # Check Winner
        if len(current_player.hand) == 0:
            self.winner = current_player
            self.status = 'GAME_OVER'
            for p in self.players:
                p.is_ready = False
            return True

        # Check UNO Failure (if just played and now 1 card left)
        # Note: Client should have sent 'say_uno' BEFORE this move or concurrent.
        # We rely on 'catch' mechanism.
        
        # Advance Turn
        self.next_turn() 
        if should_skip_next:
            self.next_turn() 

        return True

    def draw_cards(self, player, count):
        for _ in range(count):
            if not self.deck:
                self.reshuffle_discard()
            if self.deck:
                player.hand.append(self.deck.pop())
                player.said_uno = False # Reset Uno flag if you draw

    def player_draw(self, player_id):
        current_player = self.players[self.current_player_index]
        if current_player.id != player_id:
            return False

        # Scenario 1: Must draw stack
        if self.draw_stack > 0:
            qty = self.draw_stack
            self.draw_cards(current_player, qty)
            self.draw_stack = 0
            self.notification = {
                'en': f"{current_player.name} drew {qty} cards!",
                'zh': f"{current_player.name} 摸了 {qty} 张"
            }
            self.next_turn()
            return True
            
        # Scenario 2: Normal Draw
        # If already drew and is deciding (TURN_STATE = DRAWN), drawing again == PASS
        if self.turn_state == 'DRAWN':
            self.next_turn()
            return True

        # Draw 1
        self.draw_cards(current_player, 1)
        drawn_card = current_player.hand[-1]
        
        # Check if playable
        top = self.discard_pile[-1]
        
        if self.is_valid_move(drawn_card, top, self.current_color):
            # Allow player to play this card
            self.turn_state = 'DRAWN'
            # Send updated hand to client, client sees 'Pass' button and 'Play' option
            return True
        else:
            # Not playable, auto-pass
            self.notification = {
                'en': f"{current_player.name} drew a card", 
                'zh': f"{current_player.name} 摸了一张"
            }
            self.next_turn()
            return True
    
    def pass_turn(self, player_id):
        current_player = self.players[self.current_player_index]
        if current_player.id != player_id:
            return False
            
        if self.turn_state == 'DRAWN':
            self.notification = {
                'en': f"{current_player.name} passed", 
                'zh': f"{current_player.name} 跳过"
            }
            self.next_turn()
            return True
        return False

    def reshuffle_discard(self):
        if not self.discard_pile:
            return
        top = self.discard_pile.pop()
        self.deck = self.discard_pile
        self.discard_pile = [top]
        random.shuffle(self.deck)

    def to_dict(self):
        return {
            'roomId': self.room_id,
            'status': self.status,
            'players': [p.to_dict() for p in self.players],
            'currentPlayerIndex': self.current_player_index,
            'direction': self.direction,
            'discardPile': [c.to_dict() for c in self.discard_pile],
            'currentColor': self.current_color.value,
            'winner': self.winner.to_dict() if self.winner else None,
            'notification': self.notification,
            'deckCount': len(self.deck),
            'drawStack': self.draw_stack,
            'turnState': self.turn_state
        }


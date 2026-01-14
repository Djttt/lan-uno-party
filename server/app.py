from flask import Flask, request
from flask_socketio import SocketIO, emit, join_room, leave_room
from flask_cors import CORS
import uuid
from game import Game, Player

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})
app.config['SECRET_KEY'] = 'secret!'
socketio = SocketIO(app, cors_allowed_origins="*")

# Store active games: roomId -> Game instance
games = {}

@socketio.on('connect')
def handle_connect():
    print('Client connected:', request.sid)

@socketio.on('disconnect')
def handle_disconnect():
    print('Client disconnected:', request.sid)
    # Logic to handle player disconnect (remove from game, etc.)
    # This is a bit complex for a simple demo, maybe skip deep cleanup for now
    pass

@socketio.on('create_room')
def handle_create_room(data):
    # data: { playerName, avatar }
    room_id = str(uuid.uuid4())[:6].upper()
    player_id = request.sid
    
    player = Player(player_id, data.get('playerName', 'Host'), data.get('avatar', '😎'), is_host=True)
    
    new_game = Game(room_id)
    new_game.add_player(player)
    
    games[room_id] = new_game
    
    join_room(room_id)
    emit('room_created', {'roomId': room_id, 'playerId': player_id})
    emit('game_state_update', new_game.to_dict(), to=room_id)

@socketio.on('join_game')
def handle_join_game(data):
    # data: { roomId, playerName, avatar }
    room_id = data.get('roomId')
    player_name = data.get('playerName', 'Player')
    avatar = data.get('avatar', '😀')
    
    if room_id not in games:
        emit('error', {'message': 'Room not found'})
        return
        
    game = games[room_id]
    
    if game.status not in ['LOBBY', 'WAITING']:
        emit('error', {'message': 'Game already started'})
        return
    
    if len(game.players) >= 6:
        emit('error', {'message': 'Room is full'})
        return
        
    player = Player(request.sid, player_name, avatar)
    game.add_player(player)
    
    join_room(room_id)
    emit('game_state_update', game.to_dict(), to=room_id)

@socketio.on('player_ready')
def handle_player_ready(data):
    room_id = data.get('roomId')
    if room_id in games:
        game = games[room_id]
        game.set_player_ready(request.sid)
        
        # Check restart condition
        if game.status == 'GAME_OVER' and game.check_all_ready():
            game.start_game()
            
        emit('game_state_update', game.to_dict(), to=room_id)

@socketio.on('start_game')
def handle_start_game(data):
    room_id = data.get('roomId')
    if room_id in games:
        game = games[room_id]
        # Verify host
        player = game.get_player(request.sid)
        if player and player.is_host:
            if game.start_game():
                emit('game_state_update', game.to_dict(), to=room_id)
            else:
                emit('error', {'message': 'Not all players are ready'})

@socketio.on('play_card')
def handle_play_card(data):
    room_id = data.get('roomId')
    if room_id in games:
        game = games[room_id]
        if game.play_card(data.get('playerId'), data.get('cardId'), data.get('chosenColor')):
             emit('game_state_update', game.to_dict(), to=room_id)
        else:
             emit('error', {'message': 'Invalid Move'}, to=request.sid)

@socketio.on('draw_card')
def handle_draw_card(data):
    room_id = data.get('roomId')
    if room_id in games:
        game = games[room_id]
        if game.player_draw(data.get('playerId')):
             emit('game_state_update', game.to_dict(), to=room_id)

@socketio.on('pass_turn')
def handle_pass_turn(data):
    room_id = data.get('roomId')
    if room_id in games:
        game = games[room_id]
        if game.pass_turn(data.get('playerId')):
             emit('game_state_update', game.to_dict(), to=room_id)

@socketio.on('say_uno')
def handle_say_uno(data):
    room_id = data.get('roomId')
    if room_id in games:
        game = games[room_id]
        if game.set_uno_status(request.sid, True):
             emit('game_state_update', game.to_dict(), to=room_id)

@socketio.on('catch_uno')
def handle_catch_uno(data):
    room_id = data.get('roomId')
    if room_id in games:
        game = games[room_id]
        if game.catch_uno_failure(request.sid, data.get('targetId')):
             emit('game_state_update', game.to_dict(), to=room_id)

@socketio.on('send_emoji')
def handle_send_emoji(data):
    room_id = data.get('roomId')
    if room_id in games:
        # Broadcast to room
        emit('emoji_reaction', data, to=room_id)

if __name__ == '__main__':
    socketio.run(app, debug=True, host='0.0.0.0', port=5500)

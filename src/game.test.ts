import { TicTacToeGame } from './game';
import { Player, GameState } from './types';

describe('TicTacToeGame', () => {
  let game: TicTacToeGame;

  beforeEach(() => {
    game = new TicTacToeGame();
  });

  describe('Initialization', () => {
    test('should initialize with empty board', () => {
      const state = game.getState();
      expect(state.board).toEqual([
        ['', '', ''],
        ['', '', ''],
        ['', '', '']
      ]);
    });

    test('should start with X as current turn', () => {
      const state = game.getState();
      expect(state.currentTurn).toBe('X');
    });

    test('should have waiting status initially', () => {
      const state = game.getState();
      expect(state.status).toBe('waiting');
    });

    test('should have no players initially', () => {
      const state = game.getState();
      expect(state.players).toEqual({});
    });
  });

  describe('Player Management', () => {
    test('should assign first player as X', () => {
      const player = game.addPlayer('player1');
      expect(player).toBe('X');
    });

    test('should assign second player as O', () => {
      game.addPlayer('player1');
      const player = game.addPlayer('player2');
      expect(player).toBe('O');
    });

    test('should change status to playing when second player joins', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      const state = game.getState();
      expect(state.status).toBe('playing');
    });

    test('should not accept third player', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      const player = game.addPlayer('player3');
      expect(player).toBeNull();
    });

    test('should store player IDs correctly', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      const state = game.getState();
      expect(state.players.X).toBe('player1');
      expect(state.players.O).toBe('player2');
    });

    test('should remove player X', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      game.removePlayer('player1');
      const state = game.getState();
      expect(state.players.X).toBeUndefined();
      expect(state.players.O).toBe('player2');
    });

    test('should remove player O', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      game.removePlayer('player2');
      const state = game.getState();
      expect(state.players.X).toBe('player1');
      expect(state.players.O).toBeUndefined();
    });

    test('should reset game when both players leave', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      game.removePlayer('player1');
      game.removePlayer('player2');
      const state = game.getState();
      expect(state.status).toBe('waiting');
      expect(state.players).toEqual({});
    });

    test('should set status to waiting when one player leaves during game', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      game.removePlayer('player1');
      const state = game.getState();
      expect(state.status).toBe('waiting');
    });
  });

  describe('Making Moves', () => {
    beforeEach(() => {
      game.addPlayer('player1');
      game.addPlayer('player2');
    });

    test('should allow valid move', () => {
      const result = game.makeMove(0, 0, 'player1');
      expect(result.success).toBe(true);
    });

    test('should place player symbol on board', () => {
      game.makeMove(0, 0, 'player1');
      const state = game.getState();
      expect(state.board[0][0]).toBe('X');
    });

    test('should reject move from non-existent player', () => {
      const result = game.makeMove(0, 0, 'unknown');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Player not in game');
    });

    test('should reject move when not player turn', () => {
      const result = game.makeMove(0, 0, 'player2');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Not your turn');
    });

    test('should reject move on occupied cell', () => {
      game.makeMove(0, 0, 'player1');
      const result = game.makeMove(0, 0, 'player2');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Cell already occupied');
    });

    test('should reject move with invalid row', () => {
      const result = game.makeMove(3, 0, 'player1');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid position');
    });

    test('should reject move with negative row', () => {
      const result = game.makeMove(-1, 0, 'player1');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid position');
    });

    test('should reject move with invalid column', () => {
      const result = game.makeMove(0, 3, 'player1');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid position');
    });

    test('should reject move with negative column', () => {
      const result = game.makeMove(0, -1, 'player1');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid position');
    });

    test('should alternate turns', () => {
      game.makeMove(0, 0, 'player1');
      let state = game.getState();
      expect(state.currentTurn).toBe('O');

      game.makeMove(0, 1, 'player2');
      state = game.getState();
      expect(state.currentTurn).toBe('X');
    });

    test('should reject move when game is not playing', () => {
      game.removePlayer('player2');
      const result = game.makeMove(0, 0, 'player1');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Game is not in progress');
    });
  });

  describe('Win Detection', () => {
    beforeEach(() => {
      game.addPlayer('player1');
      game.addPlayer('player2');
    });

    test('should detect horizontal win in first row', () => {
      game.makeMove(0, 0, 'player1'); // X at [0,0]
      game.makeMove(1, 0, 'player2'); // O at [1,0]
      game.makeMove(0, 1, 'player1'); // X at [0,1]
      game.makeMove(1, 1, 'player2'); // O at [1,1]
      const result = game.makeMove(0, 2, 'player1'); // X at [0,2]
      
      expect(result.success).toBe(true);
      expect(result.winner).toBe('X');
      expect(game.getState().status).toBe('finished');
    });

    test('should detect horizontal win in second row', () => {
      game.makeMove(0, 0, 'player1');
      game.makeMove(1, 0, 'player2');
      game.makeMove(0, 1, 'player1');
      game.makeMove(1, 1, 'player2');
      game.makeMove(2, 0, 'player1');
      const result = game.makeMove(1, 2, 'player2');
      
      expect(result.success).toBe(true);
      expect(result.winner).toBe('O');
    });

    test('should detect horizontal win in third row', () => {
      game.makeMove(0, 0, 'player1'); // X
      game.makeMove(2, 0, 'player2'); // O at [2,0]
      game.makeMove(0, 1, 'player1'); // X
      game.makeMove(2, 1, 'player2'); // O at [2,1]
      game.makeMove(1, 1, 'player1'); // X
      const result = game.makeMove(2, 2, 'player2'); // O at [2,2] - win!
      expect(result.success).toBe(true);
      expect(result.winner).toBe('O');
    });

    test('should detect vertical win in first column', () => {
      game.makeMove(0, 0, 'player1');
      game.makeMove(0, 1, 'player2');
      game.makeMove(1, 0, 'player1');
      game.makeMove(1, 1, 'player2');
      const result = game.makeMove(2, 0, 'player1');
      
      expect(result.success).toBe(true);
      expect(result.winner).toBe('X');
    });

    test('should detect vertical win in second column', () => {
      game.makeMove(0, 1, 'player1');
      game.makeMove(0, 0, 'player2');
      game.makeMove(1, 1, 'player1');
      game.makeMove(1, 0, 'player2');
      const result = game.makeMove(2, 1, 'player1');
      
      expect(result.success).toBe(true);
      expect(result.winner).toBe('X');
    });

    test('should detect vertical win in third column', () => {
      game.makeMove(0, 2, 'player1');
      game.makeMove(0, 0, 'player2');
      game.makeMove(1, 2, 'player1');
      game.makeMove(1, 0, 'player2');
      const result = game.makeMove(2, 2, 'player1');
      
      expect(result.success).toBe(true);
      expect(result.winner).toBe('X');
    });

    test('should detect diagonal win (top-left to bottom-right)', () => {
      game.makeMove(0, 0, 'player1');
      game.makeMove(0, 1, 'player2');
      game.makeMove(1, 1, 'player1');
      game.makeMove(0, 2, 'player2');
      const result = game.makeMove(2, 2, 'player1');
      
      expect(result.success).toBe(true);
      expect(result.winner).toBe('X');
    });

    test('should detect diagonal win (top-right to bottom-left)', () => {
      game.makeMove(0, 2, 'player1');
      game.makeMove(0, 0, 'player2');
      game.makeMove(1, 1, 'player1');
      game.makeMove(1, 0, 'player2');
      const result = game.makeMove(2, 0, 'player1');
      
      expect(result.success).toBe(true);
      expect(result.winner).toBe('X');
    });

    test('should not detect win when incomplete', () => {
      game.makeMove(0, 0, 'player1');
      game.makeMove(1, 0, 'player2');
      const result = game.makeMove(0, 1, 'player1');
      
      expect(result.winner).toBeUndefined();
      expect(game.getState().status).toBe('playing');
    });
  });

  describe('Draw Detection', () => {
    beforeEach(() => {
      game.addPlayer('player1');
      game.addPlayer('player2');
    });

    test('should detect draw when board is full', () => {
      // X O X
      // O X X
      // O X O
      game.makeMove(0, 0, 'player1'); // X at [0,0]
      game.makeMove(0, 1, 'player2'); // O at [0,1]
      game.makeMove(0, 2, 'player1'); // X at [0,2]
      game.makeMove(1, 0, 'player2'); // O at [1,0]
      game.makeMove(1, 1, 'player1'); // X at [1,1]
      game.makeMove(2, 0, 'player2'); // O at [2,0]
      game.makeMove(1, 2, 'player1'); // X at [1,2]
      game.makeMove(2, 2, 'player2'); // O at [2,2]
      const result = game.makeMove(2, 1, 'player1'); // X at [2,1]
      
      expect(result.success).toBe(true);
      expect(result.isDraw).toBe(true);
      expect(game.getState().status).toBe('finished');
    });
  });

  describe('State Management', () => {
    test('should return deep clone of state', () => {
      game.addPlayer('player1');
      const state1 = game.getState();
      state1.board[0][0] = 'X';
      
      const state2 = game.getState();
      expect(state2.board[0][0]).toBe('');
    });

    test('should allow setting custom state', () => {
      const customState: GameState = {
        board: [
          ['X', '', ''],
          ['', 'O', ''],
          ['', '', '']
        ],
        currentTurn: 'X',
        status: 'playing',
        players: {
          X: 'player1',
          O: 'player2'
        }
      };

      game.setState(customState);
      const state = game.getState();
      expect(state.board[0][0]).toBe('X');
      expect(state.board[1][1]).toBe('O');
    });
  });

  describe('Reset', () => {
    test('should reset board to empty', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      game.makeMove(0, 0, 'player1');
      game.reset();
      
      const state = game.getState();
      expect(state.board).toEqual([
        ['', '', ''],
        ['', '', ''],
        ['', '', '']
      ]);
    });

    test('should reset status to waiting', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      game.reset();
      
      expect(game.getState().status).toBe('waiting');
    });

    test('should reset current turn to X', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      game.makeMove(0, 0, 'player1');
      game.reset();
      
      expect(game.getState().currentTurn).toBe('X');
    });

    test('should clear players on reset', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      game.reset();
      
      expect(game.getState().players).toEqual({});
    });
  });

  describe('Edge Cases', () => {
    test('should handle rapid successive moves', () => {
      game.addPlayer('player1');
      game.addPlayer('player2');
      
      const moves = [
        { row: 0, col: 0, player: 'player1' },
        { row: 0, col: 1, player: 'player2' },
        { row: 1, col: 0, player: 'player1' },
        { row: 1, col: 1, player: 'player2' }
      ];

      for (const move of moves) {
        const result = game.makeMove(move.row, move.col, move.player);
        expect(result.success).toBe(true);
      }

      const state = game.getState();
      expect(state.board[0][0]).toBe('X');
      expect(state.board[0][1]).toBe('O');
    });

    test('should maintain game integrity after multiple resets', () => {
      for (let i = 0; i < 3; i++) {
        game.reset();
        game.addPlayer('player1');
        game.addPlayer('player2');
        game.makeMove(0, 0, 'player1');
        
        const state = game.getState();
        expect(state.status).toBe('playing');
        expect(state.board[0][0]).toBe('X');
      }
    });
  });
});

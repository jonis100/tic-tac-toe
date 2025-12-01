import { Board, Cell, Player, GameState } from './types';

export class TicTacToeGame {
  private state: GameState;

  constructor() {
    this.state = this.initializeGame();
  }

  private initializeGame(): GameState {
    return {
      board: [
        ['', '', ''],
        ['', '', ''],
        ['', '', '']
      ],
      currentTurn: 'X',
      status: 'waiting',
      players: {}
    };
  }

  public getState(): GameState {
    return JSON.parse(JSON.stringify(this.state)); // Deep clone
  }

  public setState(state: GameState): void {
    this.state = state;
  }

  public addPlayer(playerId: string): Player | null {
    if (!this.state.players.X) {
      this.state.players.X = playerId;
      return 'X';
    } else if (!this.state.players.O) {
      this.state.players.O = playerId;
      this.state.status = 'playing';
      return 'O';
    }
    return null;
  }

  public removePlayer(playerId: string): void {
    if (this.state.players.X === playerId) {
      delete this.state.players.X;
    }
    if (this.state.players.O === playerId) {
      delete this.state.players.O;
    }
    
    if (!this.state.players.X && !this.state.players.O) {
      this.state = this.initializeGame();
    } else if (!this.state.players.X || !this.state.players.O) {
      this.state.status = 'waiting';
    }
  }

  public makeMove(row: number, col: number, playerId: string): {
    success: boolean;
    error?: string;
    winner?: Player;
    isDraw?: boolean;
  } {
    // Validate player turn
    const playerSymbol = this.getPlayerSymbol(playerId);
    if (!playerSymbol) {
      return { success: false, error: 'Player not in game' };
    }

    if (this.state.status !== 'playing') {
      return { success: false, error: 'Game is not in progress' };
    }

    if (this.state.currentTurn !== playerSymbol) {
      return { success: false, error: 'Not your turn' };
    }

    // Validate move
    if (row < 0 || row > 2 || col < 0 || col > 2) {
      return { success: false, error: 'Invalid position' };
    }

    if (this.state.board[row][col] !== '') {
      return { success: false, error: 'Cell already occupied' };
    }

    // Make move
    this.state.board[row][col] = playerSymbol;

    // Check for winner
    const winner = this.checkWinner();
    if (winner) {
      this.state.status = 'finished';
      this.state.winner = winner;
      return { success: true, winner };
    }

    // Check for draw
    if (this.isBoardFull()) {
      this.state.status = 'finished';
      return { success: true, isDraw: true };
    }

    // Switch turn
    this.state.currentTurn = this.state.currentTurn === 'X' ? 'O' : 'X';

    return { success: true };
  }

  private getPlayerSymbol(playerId: string): Player | null {
    if (this.state.players.X === playerId) return 'X';
    if (this.state.players.O === playerId) return 'O';
    return null;
  }

  private checkWinner(): Player | null {
    const board = this.state.board;

    // Check rows
    for (let i = 0; i < 3; i++) {
      if (board[i][0] && board[i][0] === board[i][1] && board[i][1] === board[i][2]) {
        return board[i][0] as Player;
      }
    }

    // Check columns
    for (let i = 0; i < 3; i++) {
      if (board[0][i] && board[0][i] === board[1][i] && board[1][i] === board[2][i]) {
        return board[0][i] as Player;
      }
    }

    // Check diagonals
    if (board[0][0] && board[0][0] === board[1][1] && board[1][1] === board[2][2]) {
      return board[0][0] as Player;
    }

    if (board[0][2] && board[0][2] === board[1][1] && board[1][1] === board[2][0]) {
      return board[0][2] as Player;
    }

    return null;
  }

  private isBoardFull(): boolean {
    return this.state.board.every(row => row.every(cell => cell !== ''));
  }

  public reset(): void {
    this.state = this.initializeGame();
  }
}
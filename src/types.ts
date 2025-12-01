// Game Types
export type Player = 'X' | 'O';
export type Cell = Player | '';
export type Board = Cell[][];
export type GameStatus = 'waiting' | 'playing' | 'finished';

// WebSocket Message Types
export interface JoinMessage {
  type: 'join';
  playerId?: string;
}

export interface MoveMessage {
  type: 'move';
  row: number;
  col: number;
  playerId: string;
}

export interface UpdateMessage {
  type: 'update';
  board: Board;
  nextTurn: Player;
  status: GameStatus;
  players: {
    X?: string;
    O?: string;
  };
}

export interface WinMessage {
  type: 'win';
  winner: Player;
  board: Board;
}

export interface DrawMessage {
  type: 'draw';
  board: Board;
}

export interface ErrorMessage {
  type: 'error';
  message: string;
}

export interface AssignedMessage {
  type: 'assigned';
  player: Player;
  playerId: string;
}

export interface WaitingMessage {
  type: 'waiting';
  message: string;
}

export type ClientMessage = JoinMessage | MoveMessage;
export type ServerMessage = UpdateMessage | WinMessage | DrawMessage | ErrorMessage | AssignedMessage | WaitingMessage;

// Server-to-Server Sync Messages (via Redis Pub/Sub)
export interface SyncGameStateMessage {
  type: 'sync_game_state';
  gameState: GameState;
  sourceServer: string;
  timestamp: number;
}

export interface SyncMoveMessage {
  type: 'sync_move';
  row: number;
  col: number;
  playerId: string;
  sourceServer: string;
  timestamp: number;
}

export type SyncMessage = SyncGameStateMessage | SyncMoveMessage;

// Game State
export interface GameState {
  board: Board;
  currentTurn: Player;
  status: GameStatus;
  players: {
    X?: string;
    O?: string;
  };
  winner?: Player;
}

import { createServer } from 'http';
import { createClient, RedisClientType } from 'redis';
import { TicTacToeGame } from './game';
import {
  ClientMessage,
  ServerMessage,
  SyncMessage,
  GameState,
  Player
} from './types';
import { WebSocketServer, WebSocket } from 'ws';

// Simple UUID generation without external dependency
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

class GameServer {
  private wss: WebSocketServer;
  private game: TicTacToeGame;
  private clients: Map<string, WebSocket>;
  private port: number;
  private serverId: string;
  private redisPublisher: RedisClientType | null = null;
  private redisSubscriber: RedisClientType | null = null;
  private redisSyncChannel = 'game:sync';

  constructor(port: number) {
    this.port = port;
    this.serverId = `server-${port}`;
    this.game = new TicTacToeGame();
    this.clients = new Map();

    const server = createServer();
    this.wss = new WebSocketServer({ server });

    this.setupWebSocketServer();
    this.setupRedis();

    server.listen(port, () => {
      console.log(`[${this.serverId}] WebSocket server running on port ${port}`);
      console.log(`[${this.serverId}] Connecting to Redis...`);
    });
  }

  private async setupRedis(): Promise<void> {
    try {
      // Setup publisher
      this.redisPublisher = createClient({
        socket: {
          host: 'localhost',
          port: 6379
        }
      });
      await this.redisPublisher.connect();
      console.log(`[${this.serverId}] Redis publisher connected`);

      // Setup subscriber
      this.redisSubscriber = createClient({
        socket: {
          host: 'localhost',
          port: 6379
        }
      });
      await this.redisSubscriber.connect();
      console.log(`[${this.serverId}] Redis subscriber connected`);

      // Subscribe to game sync messages
      await this.redisSubscriber.subscribe(this.redisSyncChannel, (message: string) => {
        try {
          const syncMessage: SyncMessage = JSON.parse(message);
          this.handleSyncMessage(syncMessage);
        } catch (error) {
          console.error(`[${this.serverId}] Error parsing sync message:`, error);
        }
      });

      console.log(`[${this.serverId}] Subscribed to Redis channel: ${this.redisSyncChannel}`);
    } catch (error) {
      console.error(`[${this.serverId}] Redis connection error:`, error);
      console.log(`[${this.serverId}] Retrying Redis connection in 5 seconds...`);
      setTimeout(() => this.setupRedis(), 5000);
    }
  }

  private setupWebSocketServer(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      const clientId = generateUUID();
      console.log(`[${this.serverId}] New client connected: ${clientId}`);

      this.clients.set(clientId, ws);

      ws.on('message', (data: Buffer) => {
        try {
          const message: ClientMessage = JSON.parse(data.toString());
          this.handleClientMessage(clientId, message, ws);
        } catch (error) {
          console.error(`[${this.serverId}] Error parsing message:`, error);
          this.sendError(ws, 'Invalid message format');
        }
      });

      ws.on('close', () => {
        console.log(`[${this.serverId}] Client disconnected: ${clientId}`);
        this.game.removePlayer(clientId);
        this.clients.delete(clientId);
        this.broadcastGameState();
        this.syncGameStateToPeer();
      });

      ws.on('error', (error) => {
        console.error(`[${this.serverId}] WebSocket error:`, error);
      });
    });
  }

  private handleClientMessage(clientId: string, message: ClientMessage, ws: WebSocket): void {
    switch (message.type) {
      case 'join':
        this.handleJoin(clientId, ws);
        break;
      case 'move':
        this.handleMove(clientId, message.row, message.col);
        break;
      default:
        this.sendError(ws, 'Unknown message type');
    }
  }

  private handleJoin(clientId: string, ws: WebSocket): void {
    const player = this.game.addPlayer(clientId);

    if (player) {
      const assignedMessage: ServerMessage = {
        type: 'assigned',
        player,
        playerId: clientId
      };
      this.send(ws, assignedMessage);
      console.log(`[${this.serverId}] Player ${clientId} assigned as ${player}`);

      this.broadcastGameState();
      this.syncGameStateToPeer();
    } else {
      this.sendError(ws, 'Game is full');
    }
  }

  private handleMove(clientId: string, row: number, col: number): void {
    const result = this.game.makeMove(row, col, clientId);

    if (!result.success) {
      const client = this.clients.get(clientId);
      if (client) {
        this.sendError(client, result.error || 'Move failed');
      }
      return;
    }

    console.log(`[${this.serverId}] Player ${clientId} made move at (${row}, ${col})`);

    if (result.winner) {
      this.broadcastWin(result.winner);
    } else if (result.isDraw) {
      this.broadcastDraw();
    } else {
      this.broadcastGameState();
    }

    // Sync move to peer server
    this.syncMoveToPeer(row, col, clientId);
  }

  private handleSyncMessage(message: SyncMessage): void {
    // Ignore messages from ourselves
    if (message.sourceServer === this.serverId) {
      return;
    }

    switch (message.type) {
      case 'sync_game_state':
        console.log(`[${this.serverId}] Received game state sync from peer`);
        this.game.setState(message.gameState);
        this.broadcastGameState();
        break;
      case 'sync_move':
        console.log(`[${this.serverId}] Received move sync from peer: (${message.row}, ${message.col})`);
        const result = this.game.makeMove(message.row, message.col, message.playerId);
        if (result.success) {
          if (result.winner) {
            this.broadcastWin(result.winner);
          } else if (result.isDraw) {
            this.broadcastDraw();
          } else {
            this.broadcastGameState();
          }
        }
        break;
    }
  }

  private broadcastGameState(): void {
    const state = this.game.getState();
    const message: ServerMessage = {
      type: 'update',
      board: state.board,
      nextTurn: state.currentTurn,
      status: state.status,
      players: state.players
    };

    this.broadcast(message);
  }

  private broadcastWin(winner: Player): void {
    const state = this.game.getState();
    const message: ServerMessage = {
      type: 'win',
      winner,
      board: state.board
    };

    this.broadcast(message);
  }

  private broadcastDraw(): void {
    const state = this.game.getState();
    const message: ServerMessage = {
      type: 'draw',
      board: state.board
    };

    this.broadcast(message);
  }

  private syncGameStateToPeer(): void {
    if (!this.redisPublisher) {
      return;
    }

    const syncMessage: SyncMessage = {
      type: 'sync_game_state',
      gameState: this.game.getState(),
      sourceServer: this.serverId,
      timestamp: Date.now()
    };

    this.redisPublisher.publish(this.redisSyncChannel, JSON.stringify(syncMessage))
      .catch(error => console.error(`[${this.serverId}] Redis publish error:`, error));
  }

  private syncMoveToPeer(row: number, col: number, playerId: string): void {
    if (!this.redisPublisher) {
      return;
    }

    const syncMessage: SyncMessage = {
      type: 'sync_move',
      row,
      col,
      playerId,
      sourceServer: this.serverId,
      timestamp: Date.now()
    };

    this.redisPublisher.publish(this.redisSyncChannel, JSON.stringify(syncMessage))
      .catch(error => console.error(`[${this.serverId}] Redis publish error:`, error));
  }

  private broadcast(message: ServerMessage): void {
    const data = JSON.stringify(message);
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  }

  private send(ws: WebSocket, message: ServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  private sendError(ws: WebSocket, message: string): void {
    const errorMessage: ServerMessage = {
      type: 'error',
      message
    };
    this.send(ws, errorMessage);
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const port = parseInt(args[0]) || 3001;

new GameServer(port);
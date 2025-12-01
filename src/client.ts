import WebSocket from 'ws';
import * as readline from 'readline';
import { ServerMessage, Board, Player } from './types';

class TicTacToeClient {
  private ws: WebSocket | null = null;
  private rl: readline.Interface;
  private playerId: string = '';
  private playerSymbol: Player | null = null;
  private currentBoard: Board = [['', '', ''], ['', '', ''], ['', '', '']];
  private isMyTurn: boolean = false;
  private gameStatus: string = 'waiting';

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  public async start(): Promise<void> {
    console.log('\n╔════════════════════════════════════════╗');
    console.log('║   Real-Time Tic-Tac-Toe Client        ║');
    console.log('║   (Two-Server Architecture)           ║');
    console.log('╚════════════════════════════════════════╝\n');

    const port = await this.promptForPort();
    this.connect(port);
  }

  private promptForPort(): Promise<number> {
    return new Promise((resolve) => {
      this.rl.question('\nSelect server:\n  1) Server A (Port 3001)\n  2) Server B (Port 3002)\nEnter choice (1 or 2): ', (answer) => {
        const choice = answer.trim();
        if (choice === '1') {
          resolve(3001);
        } else if (choice === '2') {
          resolve(3002);
        } else {
          console.log('Invalid choice. Using Server A (3001)');
          resolve(3001);
        }
      });
    });
  }

  private connect(port: number): void {
    console.log(`\nConnecting to server on port ${port}...`);
    this.ws = new WebSocket(`ws://localhost:${port}`);

    this.ws.on('open', () => {
      console.log('✓ Connected to server!\n');
      this.sendJoin();
    });

    this.ws.on('message', (data: Buffer) => {
      try {
        const message: ServerMessage = JSON.parse(data.toString());
        this.handleServerMessage(message);
      } catch (error) {
        console.error('Error parsing server message:', error);
      }
    });

    this.ws.on('close', () => {
      console.log('\n✗ Disconnected from server');
      process.exit(0);
    });

    this.ws.on('error', (error) => {
      console.error('Connection error:', error.message);
      process.exit(1);
    });
  }

  private sendJoin(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'join' }));
    }
  }

  private handleServerMessage(message: ServerMessage): void {
    switch (message.type) {
      case 'assigned':
        this.playerId = message.playerId;
        this.playerSymbol = message.player;
        console.log(`\n═══════════════════════════════════════`);
        console.log(`  You are player: ${message.player}`);
        console.log(`  Player ID: ${message.playerId}`);
        console.log(`═══════════════════════════════════════\n`);
        console.log('Waiting for another player to join...\n');
        break;

      case 'update':
        this.currentBoard = message.board;
        this.gameStatus = message.status;
        this.isMyTurn = message.nextTurn === this.playerSymbol && message.status === 'playing';
        
        this.displayBoard();
        
        if (message.status === 'playing') {
          if (this.isMyTurn) {
            console.log(`\n🎮 Your turn! (You are ${this.playerSymbol})`);
            this.promptForMove();
          } else {
            console.log(`\n⏳ Waiting for opponent's move...`);
          }
        } else if (message.status === 'waiting') {
          console.log('\n⏳ Waiting for another player...');
        }
        break;

      case 'win':
        this.currentBoard = message.board;
        this.displayBoard();
        
        if (message.winner === this.playerSymbol) {
          console.log('\n🎉 ═══════════════════════════════════════');
          console.log('   🏆  CONGRATULATIONS! YOU WON! 🏆');
          console.log('   ═══════════════════════════════════════\n');
        } else {
          console.log('\n😔 ═══════════════════════════════════════');
          console.log('      You lost. Better luck next time!');
          console.log('   ═══════════════════════════════════════\n');
        }
        
        this.promptForNewGame();
        break;

      case 'draw':
        this.currentBoard = message.board;
        this.displayBoard();
        console.log('\n🤝 ═══════════════════════════════════════');
        console.log('      It\'s a draw! Well played!');
        console.log('   ═══════════════════════════════════════\n');
        this.promptForNewGame();
        break;

      case 'error':
        console.log(`\n❌ Error: ${message.message}\n`);
        if (this.isMyTurn) {
          this.promptForMove();
        }
        break;
    }
  }

  private displayBoard(): void {
    console.log('\n    Current Board:');
    console.log('  ┌───┬───┬───┐');
    
    for (let i = 0; i < 3; i++) {
      const row = this.currentBoard[i].map(cell => cell || ' ').join(' │ ');
      console.log(`${i} │ ${row} │`);
      if (i < 2) {
        console.log('  ├───┼───┼───┤');
      }
    }
    
    console.log('  └───┴───┴───┘');
    console.log('    0   1   2  ');
  }

  private promptForMove(): void {
    this.rl.question('\nEnter your move (row col, e.g., "0 1"): ', (answer) => {
      const parts = answer.trim().split(/\s+/);
      
      if (parts.length !== 2) {
        console.log('❌ Invalid input. Please enter row and column (e.g., "0 1")');
        this.promptForMove();
        return;
      }

      const row = parseInt(parts[0]);
      const col = parseInt(parts[1]);

      if (isNaN(row) || isNaN(col) || row < 0 || row > 2 || col < 0 || col > 2) {
        console.log('❌ Invalid position. Row and column must be between 0 and 2');
        this.promptForMove();
        return;
      }

      this.sendMove(row, col);
    });
  }

  private sendMove(row: number, col: number): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'move',
        row,
        col,
        playerId: this.playerId
      }));
    }
  }

  private promptForNewGame(): void {
    this.rl.question('\nPress Enter to exit or Ctrl+C to quit...', () => {
      process.exit(0);
    });
  }
}

// Start the client
const client = new TicTacToeClient();
client.start().catch(error => {
  console.error('Failed to start client:', error);
  process.exit(1);
});
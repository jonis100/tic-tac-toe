# Real-Time Tic-Tac-Toe with Redis Pub/Sub Architecture

A real-time, multiplayer Tic-Tac-Toe game built with TypeScript, WebSockets, and Redis Pub/Sub for seamless synchronization across two independent backend servers.


## 🎥 Demo

[Screencast from 2025-12-01 12-34-48.webm](https://github.com/user-attachments/assets/3a2cb0d2-fb0a-46af-8a11-1bc79e26f41a)


## 🏗️ Architecture Overview

```
┌──────────────┐           ┌──────────────┐
│   Client A   │──WS──────▶│  Server A    │
│   (CLI)      │           │  (3001)      │
└──────────────┘           └────────┬─────┘
                                    │
                            ┌───────▼────────┐
                            │   Redis        │
                            │   Pub/Sub      │
                            │ (game:sync)    │
                            └───────┬────────┘
                                    │
┌──────────────┐           ┌────────▼─────┐
│   Client B   │──WS──────▶│  Server B    │
│   (CLI)      │           │  (3002)      │
└──────────────┘           └──────────────┘
```

### Key Design
- **Two Independent WebSocket Servers**: Clients can connect to either Server A (port 3001) or Server B (port 3002)
- **Redis Pub/Sub Channel** (`game:sync`): Enables real-time game state synchronization
- **Loose Coupling**: Servers are independent and don't need direct connections
- **Horizontal Scalability**: Easy to add more servers by subscribing to the same Redis channel
- **Real-time Updates**: Moves sync in ~10-20ms across all connected clients

### Alternative: Both Clients on Same Server

If both clients connect to the **same server**, they can still play:

```
┌──────────────┐     ┌──────────────┐
│   Client A   │     │   Client B   │
│   (CLI)      │     │   (CLI)      │
└──────┬───────┘     └───────┬──────┘
       │                     │
       └──────────┬──────────┘
                  │ WebSocket (3001)
                  ▼
         ┌─────────────────┐
         │   Server A      │
         │   (3001)        │
         │                 │
         │ Both clients    │
         │ in same Map     │
         └────────┬────────┘
                  │
          ┌───────▼────────┐
          │   Redis        │
          │   Pub/Sub      │
          │ (game:sync)    │
          └────────────────┘
```

**How it works:**
- Both clients connect to Server A via WebSocket
- Server A stores both clients in its `clients` Map
- Moves are validated locally by Server A
- Server A publishes sync messages to Redis (for consistency across servers)
- Both clients receive updates directly via local broadcast
- **Latency**: ~1-5ms (no Redis latency, direct local broadcast)

## 🚀 Quick Start (5 Minutes)

### Prerequisites
- Node.js v14+ and npm
- Redis running on `localhost:6379`

### 1. Verify Redis
```bash
redis-cli ping
# Expected: PONG

# If Redis not running, start it:
redis-server &
```

### 2. Install Dependencies
```bash
npm install
npm run build
```

### 3. Run Everything (4 Terminals)

**Terminal 1 - Server A:**
```bash
npm run server:a
```
Expected output:
```
[server-3001] WebSocket server running on port 3001
[server-3001] Redis publisher connected
[server-3001] Redis subscriber connected
[server-3001] Subscribed to Redis channel: game:sync
```

**Terminal 2 - Server B:**
```bash
npm run server:b
```

**Terminal 3 - Client A:**
```bash
npm run client
# When prompted, select: 1 (Server A - Port 3001)
```

**Terminal 4 - Client B:**
```bash
npm run client
# When prompted, select: 2 (Server B - Port 3002)
```

### 4. Play
- Enter moves as: `row col` (e.g., `1 1` for center)
- Board coordinates:
  ```
      0   1   2
    ┌───┬───┬───┐
  0 │   │   │   │
    ├───┼───┼───┤
  1 │   │   │   │
    ├───┼───┼───┤
  2 │   │   │   │
    └───┴───┴───┘
  ```

## 📋 Communication Protocol

### Client → Server (WebSocket)
```typescript
// Join game
{ type: "join" }

// Make a move
{ type: "move", row: number, col: number, playerId: string }
```

### Server → Client (WebSocket)
```typescript
// Player assignment
{ type: "assigned", player: "X"|"O", playerId: string }

// Board update
{ 
  type: "update", 
  board: Board, 
  nextTurn: Player, 
  status: GameStatus, 
  players: {X: playerId, O: playerId} 
}

// Game end
{ type: "win", winner: Player, board: Board }
{ type: "draw", board: Board }

// Errors
{ type: "error", message: string }
```

### Server ↔ Server (Redis Pub/Sub - `game:sync` channel)

**Game State Sync:**
```json
{
  "type": "sync_game_state",
  "sourceServer": "server-3001",
  "timestamp": 1701435600123,
  "gameState": {
    "board": [["X", "", ""], ["", "O", ""], ["", "", ""]],
    "currentTurn": "O",
    "status": "playing",
    "players": {"X": "uuid-1", "O": "uuid-2"}
  }
}
```

**Move Sync:**
```json
{
  "type": "sync_move",
  "row": 1,
  "col": 1,
  "playerId": "uuid-1",
  "sourceServer": "server-3001",
  "timestamp": 1701435600123
}
```

## 📁 Project Structure

```
src/
├── server.ts      # WebSocket server + Redis Pub/Sub integration
├── client.ts      # CLI client with server selection menu
├── game.ts        # Tic-Tac-Toe game logic
└── types.ts       # TypeScript interfaces
```

### Key Features
- ✅ Two independent WebSocket servers
- ✅ Redis Pub/Sub for real-time synchronization
- ✅ Automatic server reconnection (5-second retry)
- ✅ Move validation and game state management
- ✅ Win/draw detection
- ✅ Player assignment (X/O)
- ✅ CLI interface with server selection
- ✅ Type-safe with TypeScript

## 🔧 Installation Details

### Step 1: Install Node Packages
```bash
cd /path/to/TTTI
npm install
```

### Step 2: Ensure Redis is Running
```bash
# macOS (Homebrew)
brew install redis
brew services start redis

# Linux
sudo apt-get install redis-server
redis-server &

# Verify
redis-cli ping  # Should return: PONG
```

### Step 3: Build TypeScript
```bash
npm run build
# Creates compiled JavaScript in dist/ directory
```

## ✅ Testing & Code Coverage

This project includes comprehensive unit tests for the game logic with excellent code coverage.

### Running Tests

```bash
# Run tests once
npm test

# Run tests in watch mode (auto-rerun on file changes)
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Test Coverage

**Current Coverage Metrics:**
```
Statements   : 100% ( 52/52 )
Branches     : 98.33% ( 59/60 )
Functions    : 100% ( 8/8 )
Lines        : 100% ( 52/52 )
```

**Test Suite:**
- **42 comprehensive tests** covering all game logic
- ✅ Initialization (game state setup)
- ✅ Player Management (joining, leaving, assignment)
- ✅ Move Validation (valid/invalid moves, turn order, board bounds)
- ✅ Win Detection (rows, columns, diagonals)
- ✅ Draw Detection (full board scenarios)
- ✅ State Management (cloning, mutations)
- ✅ Reset Functionality (game reset)
- ✅ Edge Cases (rapid moves, multiple resets)

### Test Examples

```typescript
// Test: Player assignment
game.addPlayer('player1'); // Returns 'X'
game.addPlayer('player2'); // Returns 'O'

// Test: Move validation
game.makeMove(0, 0, 'player1'); // Success
game.makeMove(0, 0, 'player2'); // Error: Cell already occupied

// Test: Win detection
// ... place X in a row ...
game.makeMove(0, 2, 'player1'); // Returns: { success: true, winner: 'X' }
```

### Configuration

Testing uses Jest with TypeScript support:
- **Framework**: Jest
- **TypeScript Compiler**: ts-jest
- **Test Files**: `src/**/*.test.ts`
- **Coverage Reports**: Generated in `coverage/` directory

## 🎮 Game Flow

### Scenario 1: Both Clients on Different Servers (Cross-Server)

```
Client A (Server A) ──WS──► Server A (3001)
                               │
                        ┌──────▼───────┐
                        │  Redis Sync  │
                        │ (game:sync)  │
                        └──────┬───────┘
                               │
Client B (Server B) ──WS──► Server B (3002)
```

**Timeline:**
1. **Servers Start**: Both connect to Redis and subscribe to `game:sync`
2. **Client A joins Server A**: Assigned as **X**
3. **Client B joins Server B**: Assigned as **O**, Server B publishes state to Redis
4. **X's move** → Server A validates → publishes to Redis → Server B receives → updates Client B (~10-20ms)
5. **O's move** → Server B validates → publishes to Redis → Server A receives → updates Client A (~10-20ms)

**Advantages:**
- ✅ Load distributed across two servers
- ✅ Demonstrates Redis synchronization
- ✅ Scalable to many servers
- ✅ Fault tolerant (if one server down, other continues)

---

### Scenario 2: Both Clients on Same Server (Same-Server)

```
Client A ──────┐
               │ WebSocket (3001)
Client B ──────┴──► Server A (3001)
                       │
                ┌──────▼───────┐
                │  Redis Sync  │
                │ (game:sync)  │
                └──────────────┘
```

**Timeline:**
1. **Server A Starts**: Connects to Redis
2. **Client A joins**: Both in same `clients` Map → Assigned as **X**
3. **Client B joins**: Both in same `clients` Map → Assigned as **O**
4. **X's move** → Server A validates → **local broadcast** to both clients → updates immediately (~1-5ms)
5. **O's move** → Server A validates → **local broadcast** to both clients (~1-5ms)

**Advantages:**
- ✅ Lowest latency (~1-5ms) - no Redis hop needed
- ✅ Direct local broadcast to clients
- ✅ Server still publishes to Redis for consistency with other servers
- ✅ Simple, fast, single point of management

---

### Data Flow Comparison

| Aspect | Different Servers | Same Server |
|--------|-------------------|-------------|
| **Latency** | ~10-20ms | ~1-5ms |
| **Path** | Client A → Server A → Redis → Server B → Client B | Client A/B → Server A (local broadcast) |
| **Load Distribution** | Better (across servers) | All on one server |
| **Fault Tolerance** | Higher | Lower |
| **Use Case** | Production, scale | Testing, LAN gaming |

## 🧪 Testing

### Test 1: Basic Setup
```bash
redis-cli ping  # ✓ Returns PONG
npm run build   # ✓ Compiles without errors
npm run server:a & npm run server:b  # ✓ Both start
```

### Test 2: Two-Player Game
1. Start both servers
2. Connect Client A to Server A (3001)
3. Connect Client B to Server B (3002)
4. Play a complete game
5. Verify moves sync instantly between clients

### Test 3: Server Reconnection
1. Start both servers and connect clients
2. Kill one server: `kill -9 $(lsof -t -i:3001)`
3. Restart server: `npm run server:a`
4. Game resumes with synchronized state

### Test 4: Invalid Moves
- Out of turn: Server rejects
- Occupied cell: Server rejects
- Invalid coordinates: Server rejects

### Monitor Redis in Real-Time
```bash
redis-cli SUBSCRIBE game:sync
# Shows all published game messages
```

## 🛠️ Commands Reference

| Command | Description |
|---------|-------------|
| `npm run build` | Compile TypeScript to JavaScript |
| `npm run server:a` | Start Server A on port 3001 |
| `npm run server:b` | Start Server B on port 3002 |
| `npm run client` | Start CLI client |

## ⚙️ Advanced Configuration

### Custom Ports
To run servers on different ports:
```bash
ts-node src/server.ts 3003
```

### Production Build
```bash
npm run build
node dist/server.js 3001
node dist/server.js 3002
```

## 🐛 Troubleshooting

### Redis Connection Error
```
[server-3001] Redis connection error: connect ECONNREFUSED
```
**Fix**: Start Redis
```bash
redis-server
# Or
brew services start redis
```

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::3001
```
**Fix**: Kill process on port
```bash
lsof -ti:3001 | xargs kill -9
```

### Clients Not Syncing
1. Verify Redis: `redis-cli ping` → `PONG`
2. Check both servers show Redis connection logs
3. Verify clients on different servers (3001 vs 3002)
4. Monitor Redis: `redis-cli SUBSCRIBE game:sync`

### Build Errors
```bash
npm run build
# Check for TypeScript compilation errors
```

## 📊 Performance Characteristics

| Metric | Value |
|--------|-------|
| Client-to-Server Latency | ~1-5ms |
| Redis Message Latency | ~1-10ms |
| Total Move Propagation | ~10-20ms |
| Concurrent Clients | Unlimited |
| Concurrent Servers | 1000+ |

## 🔄 How Redis Pub/Sub Works

1. **Loose Coupling**: Servers don't need direct connections
2. **Publisher Pattern**: Each server can publish to the channel
3. **Subscriber Pattern**: Each server subscribes and receives all messages
4. **Message Ordering**: Timestamps help maintain consistency
5. **Scalability**: Add servers without code changes

## 🔒 Error Handling

- **Invalid Moves**: Validation on server, error sent to client
- **Out-of-Turn**: Rejected with error message
- **Network Issues**: Automatic reconnection with retry
- **Redis Disconnection**: Graceful degradation, reconnect attempts
- **Message Format**: Type validation for all messages

## 📝 Architecture Decisions

### Why Redis Pub/Sub?
- **Decoupling**: No direct server connections needed
- **Scalability**: Easily add N servers to the channel
- **Reliability**: Messages delivered to all subscribers
- **Simplicity**: Less code than direct WebSocket connections
- **Industry Standard**: Proven pattern for distributed systems

### Why Independent Game State?
- **Fault Tolerance**: One server failure doesn't stop others
- **Consistency**: Both servers validate independently
- **Performance**: No single point of bottleneck

### Why WebSocket for Clients?
- **Real-Time**: Two-way communication without polling
- **Efficiency**: Minimal overhead after connection
- **Simplicity**: Native browser support (if web client added)

## 🚀 Future Enhancements

- [ ] Game rooms (multiple concurrent games)
- [ ] Player authentication and sessions
- [ ] Game history and replay functionality
- [ ] Web-based UI client (in addition to CLI)
- [ ] Spectator mode
- [ ] Rating/leaderboard system
- [ ] Redis persistence for game history
- [ ] Load balancing across servers

## 📦 Dependencies

```json
{
  "ws": "^8.14.2",
  "redis": "^4.6.10"
}
```

DevDependencies:
- TypeScript ^5.2.2
- ts-node ^10.9.1
- @types/node, @types/ws for type definitions

## 📄 License

MIT

---

**Happy playing! 🎮**

For issues or questions, check server logs with timestamps and monitor Redis messages using `redis-cli SUBSCRIBE game:sync`.

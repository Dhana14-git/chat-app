# NEXUS — Real-Time Chat Application

A production-grade real-time chat system built with **React.js**, **Node.js + Socket.io**, and **MongoDB**.

---

## Architecture Overview

```
chat-app/
├── server/                    # Node.js backend
│   ├── index.js               # HTTP server entry point
│   ├── app.js                 # Express app (REST API only)
│   ├── config/
│   │   └── database.js        # MongoDB connection
│   ├── models/
│   │   ├── User.js            # User schema (auth, presence)
│   │   ├── Room.js            # Room schema (members, metadata)
│   │   └── Message.js         # Message schema (soft delete, read receipts)
│   ├── middleware/
│   │   ├── auth.js            # JWT auth (HTTP + Socket)
│   │   └── errorHandler.js    # Centralized error handling
│   ├── routes/
│   │   ├── auth.js            # /api/auth/*
│   │   ├── rooms.js           # /api/rooms/*
│   │   ├── messages.js        # /api/messages/*
│   │   └── users.js           # /api/users/*
│   └── socket/                # Socket.io layer (FULLY SEPARATED from REST)
│       ├── index.js           # Socket.io init + global middleware
│       ├── handlers/
│       │   ├── connectionHandler.js  # Session init, room rejoin
│       │   ├── messageHandler.js     # send, edit, delete, read receipts
│       │   ├── roomHandler.js        # join, leave, typing indicators
│       │   └── presenceHandler.js    # online, away, offline
│       └── services/
│           └── presenceService.js    # Presence state management
│
└── client/                    # React frontend
    └── src/
        ├── context/
        │   ├── AuthContext.js        # JWT auth state + socket init
        │   └── SocketContext.js      # Socket.io events, presence, typing
        ├── hooks/
        │   ├── useMessages.js        # Message CRUD + real-time sync
        │   ├── useRooms.js           # Room list + join/leave
        │   └── useTyping.js          # Debounced typing indicators
        ├── utils/
        │   ├── api.js                # Axios instance with JWT interceptor
        │   └── socket.js             # Singleton socket instance
        └── components/
            ├── AuthPage              # Login / Register
            ├── ChatApp               # Root layout (sidebar + main)
            ├── Sidebar               # Room list + user footer
            ├── ChatRoom              # Active room container
            ├── RoomHeader            # Room name + member count
            ├── MessageList           # Virtualized list + date separators
            ├── MessageItem           # Single message (edit/delete)
            ├── MessageInput          # Textarea + send + typing
            ├── MemberPanel           # Online/offline member list
            ├── CreateRoomModal       # New room dialog
            └── WelcomeScreen         # Empty state
```

---

## Features

| Feature | Implementation |
|---|---|
| Real-time bi-directional messaging | Socket.io `message:send` → `message:new` broadcast |
| Socket rooms & event lifecycle | `room:join`, `room:leave`, auto-rejoin on reconnect |
| Persistent message storage | MongoDB with pagination (`createdAt` index) |
| User presence tracking | `user:presence` events, DB `status` field, visibility API |
| Timestamped messages | `createdAt` via Mongoose timestamps |
| Separated socket / API logic | `server/socket/` vs `server/routes/` — no cross-imports |
| Scalable architecture | Stateless JWT, horizontal scaling via Redis adapter (documented below) |

---

## Socket Event Reference

### Client → Server

| Event | Payload | Description |
|---|---|---|
| `room:join` | `{ roomId }` | Join a room, get message history |
| `room:leave` | `{ roomId }` | Leave a room |
| `message:send` | `{ roomId, content, replyTo? }` | Send a message |
| `message:edit` | `{ messageId, content }` | Edit own message |
| `message:delete` | `{ messageId }` | Soft-delete own message |
| `message:read` | `{ roomId }` | Mark messages as read |
| `typing:start` | `{ roomId }` | User started typing |
| `typing:stop` | `{ roomId }` | User stopped typing |
| `presence:away` | — | User went away (tab hidden) |
| `presence:online` | — | User returned |
| `presence:room_users` | `{ roomId }` | Request current online users |

### Server → Client

| Event | Payload | Description |
|---|---|---|
| `session` | `{ userId, username, rooms }` | Initial session data |
| `message:new` | `Message` | New message in room |
| `message:edited` | `Message` | Edited message |
| `message:deleted` | `{ messageId, roomId }` | Deleted message |
| `message:read_receipt` | `{ roomId, userId }` | Read receipt |
| `user:presence` | `{ userId, status, lastSeen }` | Presence change |
| `typing:update` | `{ roomId, userId, isTyping }` | Typing update |
| `room:user_joined` | `{ roomId, user }` | Someone joined |
| `room:user_left` | `{ roomId, userId }` | Someone left |

---

## Setup & Running

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone & Install

```bash
git clone <repo>
cd chat-app
npm run install:all
```

### 2. Configure Environment

```bash
cp server/.env.example server/.env
# Edit server/.env with your MongoDB URI and JWT secret
```

### 3. Run (Development)

```bash
npm run dev
# Server: http://localhost:5000
# Client: http://localhost:3000
```

---

## Scaling to Production

### Redis Adapter for Multi-Node Deployments

When running multiple Node.js instances, Socket.io rooms are in-memory per process. Add the Redis adapter so all nodes share room state:

```bash
npm install @socket.io/redis-adapter redis
```

In `server/socket/index.js`:
```js
const { createAdapter } = require('@socket.io/redis-adapter');
const { createClient } = require('redis');

const pubClient = createClient({ url: process.env.REDIS_URL });
const subClient = pubClient.duplicate();
await Promise.all([pubClient.connect(), subClient.connect()]);
io.adapter(createAdapter(pubClient, subClient));
```

### MongoDB Indexing

The following indexes are already defined in the models:

```js
// Message: fast room queries
messageSchema.index({ room: 1, createdAt: -1 });

// Room: member lookup
roomSchema.index({ 'members.user': 1 });
```

For high-traffic deployments, add a TTL index to auto-expire old messages:
```js
messageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }); // 90 days
```

### Environment Variables (Production)

```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
JWT_SECRET=<256-bit random string>
JWT_EXPIRES_IN=7d
CLIENT_URL=https://your-frontend.com
REDIS_URL=redis://...
```

---

## REST API Reference

### Auth
- `POST /api/auth/register` — `{ username, email, password }`
- `POST /api/auth/login` — `{ email, password }`
- `GET  /api/auth/me` — current user (requires JWT)

### Rooms
- `GET  /api/rooms` — list public + joined rooms
- `POST /api/rooms` — create room `{ name, description, type }`
- `GET  /api/rooms/:id` — room detail + members
- `POST /api/rooms/:id/join` — join a room
- `POST /api/rooms/:id/leave` — leave a room
- `GET  /api/rooms/:id/members` — members with presence

### Messages
- `GET    /api/messages/:roomId?page=1&limit=50` — paginated history
- `PATCH  /api/messages/:id` — edit message
- `DELETE /api/messages/:id` — soft delete

### Users
- `GET   /api/users` — all users with presence
- `GET   /api/users/:id` — user profile
- `PATCH /api/users/me` — update profile

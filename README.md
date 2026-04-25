# 📦 BoxRoom

A multiplayer room where you're a named box. Move around, chat, vibe.

## Setup

### On Replit
1. Create a new **Node.js** Repl
2. Paste all files into the project, matching the folder structure below
3. In the Shell run:
   ```
   npm install
   ```
4. Click **Run** (or `node server.js`)
5. Open the Replit webview — multiple tabs/people can join!

### Locally
```bash
npm install
node server.js
# open http://localhost:3000
```

## File Structure

```
boxroom/
├── server.js          ← Express + Socket.io server
├── package.json
└── public/
    ├── index.html     ← Join / name-entry page
    ├── room.html      ← The actual game room
    ├── css/
    │   └── style.css
    └── js/
        └── game.js    ← Canvas rendering + socket client
```

## Controls

| Key | Action |
|-----|--------|
| WASD / Arrow Keys | Move your box |
| Enter | Focus chat |
| Escape | Unfocus chat |

## Features
- Real-time multiplayer movement via WebSockets
- Named colored boxes with eyes
- Live chat with join/leave notifications
- Player count display
- Canvas scales to fit window
- Up to whatever Socket.io can handle (plenty for a casual room)

## Customizing
- Change room size: edit `ROOM_WIDTH` / `ROOM_HEIGHT` in `server.js`
- Change speed: edit `SPEED` in `server.js`
- Add more box colors: add hex values to the `colors` array in `server.js`
- Player size: `PLAYER_SIZE` in both `server.js` and `game.js`

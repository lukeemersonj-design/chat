const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

// Game state
const players = {};

const ROOM_WIDTH = 1200;
const ROOM_HEIGHT = 700;
const PLAYER_SIZE = 50;
const SPEED = 4;

io.on("connection", (socket) => {
  console.log(`Player connected: ${socket.id}`);

  // New player joins
  socket.on("join", (name) => {
    const trimmed = (name || "").trim().slice(0, 20) || "Anonymous";

    players[socket.id] = {
      id: socket.id,
      name: trimmed,
      x: Math.floor(Math.random() * (ROOM_WIDTH - PLAYER_SIZE)),
      y: Math.floor(Math.random() * (ROOM_HEIGHT - PLAYER_SIZE)),
      color: randomColor(),
    };

    // Send this player their own info + all existing players
    socket.emit("init", {
      self: players[socket.id],
      players: players,
      room: { width: ROOM_WIDTH, height: ROOM_HEIGHT },
    });

    // Tell everyone else about the new player
    socket.broadcast.emit("player_joined", players[socket.id]);

    // Announce in chat
    io.emit("chat_message", {
      system: true,
      text: `${trimmed} joined the room`,
    });
  });

  // Player moves
  socket.on("move", (dir) => {
    const p = players[socket.id];
    if (!p) return;

    if (dir.up)    p.y = Math.max(0, p.y - SPEED);
    if (dir.down)  p.y = Math.min(ROOM_HEIGHT - PLAYER_SIZE, p.y + SPEED);
    if (dir.left)  p.x = Math.max(0, p.x - SPEED);
    if (dir.right) p.x = Math.min(ROOM_WIDTH - PLAYER_SIZE, p.x + SPEED);

    io.emit("player_moved", { id: socket.id, x: p.x, y: p.y });
  });

  // Chat message
  socket.on("chat", (text) => {
    const p = players[socket.id];
    if (!p) return;
    const safe = String(text).trim().slice(0, 200);
    if (!safe) return;
    io.emit("chat_message", {
      system: false,
      name: p.name,
      color: p.color,
      text: safe,
    });
  });

  // Disconnect
  socket.on("disconnect", () => {
    const p = players[socket.id];
    if (p) {
      io.emit("player_left", socket.id);
      io.emit("chat_message", {
        system: true,
        text: `${p.name} left the room`,
      });
      delete players[socket.id];
    }
    console.log(`Player disconnected: ${socket.id}`);
  });
});

function randomColor() {
  const colors = [
    "#FF6B6B", "#FF9F43", "#FECA57", "#48DBFB",
    "#FF9FF3", "#54A0FF", "#5F27CD", "#00D2D3",
    "#1DD1A1", "#C8D6E5",
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`BoxRoom running on http://localhost:${PORT}`);
});

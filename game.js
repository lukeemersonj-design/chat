// ─── Setup ───────────────────────────────────────────────────────────────────
const name = sessionStorage.getItem("boxroom_name");
if (!name) window.location.href = "index.html";

document.getElementById("selfName").textContent = name;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const chatMessages = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");
const playerCountEl = document.getElementById("playerCount");

const socket = io();

// ─── State ────────────────────────────────────────────────────────────────────
let self = null;
let players = {};
let room = { width: 1200, height: 700 };

const PLAYER_SIZE = 50;

// Input
const keys = {};
let isChatFocused = false;

// ─── Socket events ────────────────────────────────────────────────────────────

socket.on("connect", () => {
  socket.emit("join", name);
});

socket.on("init", (data) => {
  self = data.self;
  players = data.players;
  room = data.room;
  resizeCanvas();
  updatePlayerCount();
});

socket.on("player_joined", (p) => {
  players[p.id] = p;
  updatePlayerCount();
});

socket.on("player_left", (id) => {
  delete players[id];
  updatePlayerCount();
});

socket.on("player_moved", ({ id, x, y }) => {
  if (players[id]) {
    players[id].x = x;
    players[id].y = y;
  }
});

socket.on("chat_message", (msg) => {
  appendChat(msg);
});

// ─── Canvas sizing ────────────────────────────────────────────────────────────

function resizeCanvas() {
  // Fit canvas to available space while keeping room aspect ratio
  const wrap = canvas.parentElement;
  const maxW = wrap.clientWidth - 40;
  const maxH = wrap.clientHeight - 40;
  const scale = Math.min(maxW / room.width, maxH / room.height, 1);

  canvas.width = room.width;
  canvas.height = room.height;
  canvas.style.width = Math.floor(room.width * scale) + "px";
  canvas.style.height = Math.floor(room.height * scale) + "px";
}

window.addEventListener("resize", resizeCanvas);

// ─── Input ────────────────────────────────────────────────────────────────────

document.addEventListener("keydown", (e) => {
  if (isChatFocused) {
    if (e.key === "Escape") chatInput.blur();
    return;
  }
  // Open chat with Enter
  if (e.key === "Enter") {
    chatInput.focus();
    return;
  }
  keys[e.key] = true;
});

document.addEventListener("keyup", (e) => {
  keys[e.key] = false;
});

chatInput.addEventListener("focus", () => { isChatFocused = true; });
chatInput.addEventListener("blur",  () => { isChatFocused = false; });

chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendChat();
});

sendBtn.addEventListener("click", sendChat);

function sendChat() {
  const text = chatInput.value.trim();
  if (!text) return;
  socket.emit("chat", text);
  chatInput.value = "";
}

// ─── Game loop ────────────────────────────────────────────────────────────────

let lastSent = 0;

function gameLoop(ts) {
  // Movement
  const dir = {
    up:    keys["ArrowUp"]    || keys["w"] || keys["W"],
    down:  keys["ArrowDown"]  || keys["s"] || keys["S"],
    left:  keys["ArrowLeft"]  || keys["a"] || keys["A"],
    right: keys["ArrowRight"] || keys["d"] || keys["D"],
  };

  const moving = dir.up || dir.down || dir.left || dir.right;

  if (moving && ts - lastSent > 16) { // ~60fps cap on sends
    socket.emit("move", dir);
    lastSent = ts;
  }

  draw();
  requestAnimationFrame(gameLoop);
}

// ─── Drawing ──────────────────────────────────────────────────────────────────

function draw() {
  ctx.clearRect(0, 0, room.width, room.height);

  // Background
  ctx.fillStyle = "#0e0e0f";
  ctx.fillRect(0, 0, room.width, room.height);

  // Grid
  ctx.strokeStyle = "#1a1a1c";
  ctx.lineWidth = 1;
  const grid = 50;
  for (let x = 0; x <= room.width; x += grid) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, room.height);
    ctx.stroke();
  }
  for (let y = 0; y <= room.height; y += grid) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(room.width, y);
    ctx.stroke();
  }

  // Draw all players
  for (const id in players) {
    const p = players[id];
    const isSelf = self && id === self.id;
    drawPlayer(p, isSelf);
  }
}

function drawPlayer(p, isSelf) {
  const x = p.x;
  const y = p.y;
  const s = PLAYER_SIZE;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(x + 4, y + 4, s, s);

  // Box
  ctx.fillStyle = p.color;
  ctx.fillRect(x, y, s, s);

  // Self outline glow
  if (isSelf) {
    ctx.strokeStyle = "#e8ff57";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 1, y - 1, s + 2, s + 2);
  }

  // Inner square detail
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(x + 6, y + 6, s - 12, s - 12);

  // Eyes (two small squares)
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(x + 13, y + 16, 8, 8);
  ctx.fillRect(x + 29, y + 16, 8, 8);

  // Name label
  ctx.font = "bold 11px 'Space Mono', monospace";
  ctx.textAlign = "center";
  const label = p.name;
  const textX = x + s / 2;
  const textY = y - 8;

  // Label background
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(textX - tw / 2 - 4, textY - 12, tw + 8, 16);

  // Label text
  ctx.fillStyle = isSelf ? "#e8ff57" : "#e8e8e0";
  ctx.fillText(label, textX, textY);
  ctx.textAlign = "left";
}

// ─── Chat UI ──────────────────────────────────────────────────────────────────

function appendChat(msg) {
  const el = document.createElement("div");
  el.className = "chat-msg" + (msg.system ? " system" : "");

  if (msg.system) {
    el.textContent = msg.text;
  } else {
    const nameEl = document.createElement("div");
    nameEl.className = "msg-name";
    nameEl.style.color = msg.color;
    nameEl.textContent = msg.name;

    const textEl = document.createElement("div");
    textEl.className = "msg-text";
    textEl.textContent = msg.text;

    el.appendChild(nameEl);
    el.appendChild(textEl);
  }

  chatMessages.appendChild(el);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  // Keep max 100 messages
  while (chatMessages.children.length > 100) {
    chatMessages.removeChild(chatMessages.firstChild);
  }
}

// ─── Misc ──────────────────────────────────────────────────────────────────────

function updatePlayerCount() {
  const count = Object.keys(players).length;
  playerCountEl.textContent = `${count} online`;
}

// ─── Start ────────────────────────────────────────────────────────────────────

requestAnimationFrame(gameLoop);

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const fs = require("fs");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.json({ limit: "25mb" }));

// === AUTO-INJECT GLOBAL ENGINE INTO ALL 43 HTML SCREENS ===
app.use((req, res, next) => {
  if (req.method === "GET" && (req.path === "/" || req.path.endsWith(".html"))) {
    const fileName = req.path === "/" ? "index.html" : req.path.slice(1);
    const filePath = path.join(__dirname, fileName);
    if (fs.existsSync(filePath)) {
      let html = fs.readFileSync(filePath, "utf8");
      const tags = `\n<script src="/socket.io/socket.io.js"></script>\n<script src="/app_global.js?v=10"></script>\n</body>`;
      html = html.includes("</body>") ? html.replace("</body>", tags) : html + tags;
      return res.type("html").send(html);
    }
  }
  next();
});

app.use(express.static(path.join(__dirname)));

// === PERSISTENT + LIVE MEMORY STORES ===
const USERS_FILE = path.join(__dirname, "users.json");
function loadUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
  } catch (e) {}
  return {};
}
function saveUsers(data) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));
  } catch (e) {}
}

global.liveUsers = loadUsers();
global.pendingRequests = {};
global.acceptedAlerts = {};
global.offlineMessages = {};

// === REST API FOR INSTANT USER SEARCH ===
app.get("/api/search_users", (req, res) => {
  const q = (req.query.q || "").toLowerCase().replace("@", "").trim();
  const all = Object.values(global.liveUsers || {});
  const matches = q
    ? all.filter((u) => (u.username || "").includes(q) || (u.name || "").toLowerCase().includes(q))
    : all;
  res.json({ ok: true, users: matches });
});

// === REAL-TIME SOCKET.IO ENGINE ===
io.on("connection", (socket) => {
  // 1. Register or refresh user
  socket.on("register_live_user", (user) => {
    if (!user || !user.username) return;
    const uname = user.username.toLowerCase().replace("@", "").trim();
    if (!uname) return;

    global.liveUsers[uname] = {
      name: user.name || uname,
      username: uname,
      phone: user.phone || "",
      socketId: socket.id,
      online: true
    };
    socket.username = uname;
    saveUsers(global.liveUsers);
  });

  // 2. Search users live
  socket.on("search_live_users", (q) => {
    const query = (q || "").toLowerCase().replace("@", "").trim();
    const matches = Object.values(global.liveUsers || {}).filter(
      (u) => (u.username || "").includes(query) || (u.name || "").toLowerCase().includes(query)
    );
    socket.emit("search_live_results", matches);
  });

  // 3. Send follow request
  socket.on("send_follow_request", ({ from, fromName, to }) => {
    if (!from || !to) return;
    const a = from.toLowerCase().replace("@", "").trim();
    const b = to.toLowerCase().replace("@", "").trim();
    global.pendingRequests[b] = global.pendingRequests[b] || [];
    if (!global.pendingRequests[b].some((r) => r.from === a)) {
      global.pendingRequests[b].push({ from: a, fromName: fromName || a });
    }
    const target = global.liveUsers[b];
    if (target && target.socketId) {
      io.to(target.socketId).emit("incoming_follow_request", { from: a, fromName: fromName || a });
    }
  });

  // 4. Sync pending requests & accept alerts
  socket.on("check_pending_requests", (username) => {
    const u = (username || "").toLowerCase().replace("@", "").trim();
    const list = global.pendingRequests[u] || [];
    list.forEach((reqItem) => socket.emit("incoming_follow_request", reqItem));

    const accList = global.acceptedAlerts[u] || [];
    if (accList.length > 0) {
      accList.forEach((item) => socket.emit("follow_request_accepted", item));
      global.acceptedAlerts[u] = [];
    }
  });

  // 5. Accept follow request
  socket.on("accept_follow_request", ({ from, fromName, to }) => {
    if (!from || !to) return;
    const acceptor = from.toLowerCase().replace("@", "").trim();
    const requester = to.toLowerCase().replace("@", "").trim();
    if (global.pendingRequests[acceptor]) {
      global.pendingRequests[acceptor] = global.pendingRequests[acceptor].filter((r) => r.from !== requester);
    }
    global.acceptedAlerts[requester] = global.acceptedAlerts[requester] || [];
    global.acceptedAlerts[requester].push({ by: acceptor, byName: fromName || acceptor });

    const reqTarget = global.liveUsers[requester];
    if (reqTarget && reqTarget.socketId) {
      io.to(reqTarget.socketId).emit("follow_request_accepted", { by: acceptor, byName: fromName || acceptor });
    }
  });

  // 6. Real-time + offline private messaging
  socket.on("private_message", (data) => {
    if (!data || !data.to) return;
    const toUser = data.to.toLowerCase().replace("@", "").trim();
    const fromUser = (data.from || socket.username || "user").toLowerCase().replace("@", "").trim();
    const msgText = data.text || data.content || "";
    if (!msgText && !data.media) return;

    const payload = {
      id: Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      from: fromUser,
      fromName: data.fromName || fromUser,
      to: toUser,
      text: msgText,
      media: data.media || null,
      time: data.time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    global.offlineMessages[toUser] = global.offlineMessages[toUser] || [];
    global.offlineMessages[toUser].push(payload);

    const target = global.liveUsers[toUser];
    if (target && target.socketId) {
      io.to(target.socketId).emit("receive_private_message", payload);
    }
  });

  // 7. Sync offline/unread messages
  socket.on("sync_my_messages", (username) => {
    const u = (username || "").toLowerCase().replace("@", "").trim();
    const msgs = global.offlineMessages[u] || [];
    if (msgs.length > 0) {
      socket.emit("bulk_receive_messages", msgs);
      global.offlineMessages[u] = [];
    }
  });

  // 8. Real-time 2-Phone Voice & Video Call Signaling (WebRTC)
  socket.on("call_user", ({ from, fromName, to, type, offer }) => {
    const target = global.liveUsers[(to || "").toLowerCase().replace("@", "").trim()];
    if (target && target.socketId) {
      io.to(target.socketId).emit("incoming_call", { from, fromName, type, offer });
    }
  });

  socket.on("answer_call", ({ to, answer }) => {
    const target = global.liveUsers[(to || "").toLowerCase().replace("@", "").trim()];
    if (target && target.socketId) {
      io.to(target.socketId).emit("call_answered", { answer });
    }
  });

  socket.on("ice_candidate", ({ to, candidate }) => {
    const target = global.liveUsers[(to || "").toLowerCase().replace("@", "").trim()];
    if (target && target.socketId) {
      io.to(target.socketId).emit("ice_candidate", { candidate });
    }
  });

  socket.on("end_call", ({ to }) => {
    const target = global.liveUsers[(to || "").toLowerCase().replace("@", "").trim()];
    if (target && target.socketId) {
      io.to(target.socketId).emit("call_ended");
    }
  });

  socket.on("disconnect", () => {
    if (socket.username && global.liveUsers[socket.username]) {
      global.liveUsers[socket.username].online = false;
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("ChatBox Clean Server running on port " + PORT));

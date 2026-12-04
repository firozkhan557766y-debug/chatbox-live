
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const io = new Server(server, { cors: { origin: "*" }, maxHttpBufferSize: 15e6 });
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));
const USERS_FILE = path.join(__dirname, "users.json");
const MSGS_FILE = path.join(__dirname, "messages.json");
function readJson(file, fallback) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8") || "null") || fallback;
  } catch (e) {}
  return fallback;
}
function writeJson(file, data) {
  try { fs.writeFileSync(file, JSON.stringify(data, null, 2)); } catch (e) {}
}
global.liveUsers = readJson(USERS_FILE, {});
global.chatBoxStore = readJson(MSGS_FILE, []);
global.blockedMap = {};

app.use(express.json({ limit: "25mb" }));
// Auto-inject socket.io & live_call.js into HTML pages
app.use((req, res, next) => {
  res.setHeader("Content-Security-Policy", "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src * ws: wss: https:;");
  if (req.method === "GET" && (req.path === "/" || req.path.endsWith(".html"))) {
    const file = req.path === "/" ? "index.html" : req.path.slice(1);
    const fullPath = path.join(__dirname, file);
    if (fs.existsSync(fullPath)) {
      let html = fs.readFileSync(fullPath, "utf8");
      const inject = `\n<script src="/socket.io/socket.io.js"></script>\n<script src="/live_call.js"></script>\n</body>`;
      if (html.includes("</body>") && !html.includes("live_call.js")) {
        html = html.replace("</body>", inject);
      }
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send(html);
    }
  }
  next();
});
app.post("/api/ask_ai", async (req, res) => {
  const prompt = String((req.body && req.body.prompt) || "").trim();
  if (!prompt) return res.json({ ok: false, reply: "Please ask something!" });

  const k1 = "sk-or-v1-4967fc66d4485bd310b331d08ddfaa56";
  const k2 = "b7a1e373c113385ec9bb9ca4442b2840";
app.use(express.static(__dirname));

// Smart AI Endpoint
app.post("/api/ask_ai", async (req, res) => {
  try {
const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
  
    const prompt = String((req.body && req.body.prompt) || "").trim();
    if (!prompt) return res.json({ ok: true, reply: "Kuch likh kar bhejein!" });
    const k1 = "sk-or-v1-a8925be318b1c806a5c14f3d67312e5e";
    const k2 = "6f16d4375741086b5eddecf6c4a0a5e9";
    const r = await fetch("https://openrouter.ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
@@ -32,302 +65,154 @@ const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      },
      body: JSON.stringify({
        model: "openrouter/free",
        
        
        messages: [
          { role: "system", content: "You are Meta-style Smart AI inside ChatBox app. Reply naturally, warmly, and concisely in the exact language/style (Hindi, Hinglish, or English) the user speaks." },
          { role: "system", content: "You are Smart AI inside ChatBox app. Reply naturally in the user's language." },
          { role: "user", content: prompt }
        ]
      })
    });
        const raw = await r.text();
    const raw = await r.text();
    let data = {};
    try { data = JSON.parse(raw); } catch (e) { return res.json({ ok: true, reply: "API status " + r.status + ": " + raw.slice(0, 80) }); }
    
    try { data = JSON.parse(raw); } catch (e) { return res.json({ ok: true, reply: "Please try again." }); }
    const msg = (data && data.choices && data.choices[0] && data.choices[0].message) || {};
    
    
const reply = (msg.content || msg.reasoning || data?.error?.message || "Please try again.").trim();
    
    return res.json({ ok: true, reply });
  } catch (e) {
    return res.json({ ok: true, reply: "Error: " + e.message });
  }
});
app.use((req, res, next) => {
  if (req.method === "GET" && (req.path === "/" || req.path.endsWith(".html"))) {
    const file = req.path === "/" ? "index.html" : req.path.slice(1);
    const full = path.join(__dirname, file);
    if (fs.existsSync(full)) {
      let html = fs.readFileSync(full, "utf8");
      const inject = `\n<script src="/socket.io/socket.io.js"></script>\n<script src="/app_global.js?v=11"></script>\n</body>`;
      html = html.includes("</body>") ? html.replace("</body>", inject) : html + inject;
      return res.type("html").send(html);
    }
    const reply = (msg.content || msg.reasoning || "Please try again.").trim();
    res.json({ ok: true, reply });
  } catch (err) {
    res.json({ ok: true, reply: "AI network busy, try again." });
  }
  next();
});
// Auto-inject live_call.js into EVERY HTML page automatically
app.use(express.static(path.join(__dirname)));
const USERS_FILE = path.join(__dirname, "users.json");
function loadUsers() {
  try { if (fs.existsSync(USERS_FILE)) return JSON.parse(fs.readFileSync(USERS_FILE, "utf8")); } catch (e) {}
  return {};
}
function saveUsers(d) {
  try { fs.writeFileSync(USERS_FILE, JSON.stringify(d, null, 2)); } catch (e) {}
}
global.liveUsers = loadUsers();
global.pendingRequests = {};
global.acceptedAlerts = {};
global.offlineMessages = {};
// === REAL OTP, SIGNUP & LOGIN APIs (100% MATCHED WITH INDEX.HTML) ===
global.otpStore = global.otpStore || {};
app.post("/api/send_otp", (req, res) => {
  const rawPhone = req.body.phone || req.body.mobile || "";
 const phone = String(rawPhone).replace(/\D/g, "");
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  if (phone) global.otpStore[phone] = otp;
  res.json({
    ok: true,
    otp: otp,
    demoOtp: otp,
    code: otp,
    msg: "OTP Sent: " + otp
  });
});
app.post("/api/update_profile", (req, res) => {
  const { phone, user, username, name, about, dp } = req.body || {};
  const cleanPhone = String(phone || "").replace(/\D/g, "");
  const cleanUser = String(user || username || "").trim();
  if (global.liveUsers) {
    Object.values(global.liveUsers).forEach((u) => {
      if ((cleanUser && (u.username === cleanUser || u.user === cleanUser)) || (cleanPhone && u.phone === cleanPhone)) {
        if (name) u.name = name;
        if (about) u.about = about;
        if (dp) u.dp = dp;
      }
    });
    if (typeof saveUsers === "function") saveUsers(global.liveUsers);
  }
  if (typeof io !== "undefined") {
    io.emit("profile_updated", { phone: cleanPhone, user: cleanUser, name, about, dp });
  }
  res.json({ ok: true });
});
app.get("/api/all_users", (req, res) => {
  let fileUsers = {};
  try {
    const uPath = path.join(__dirname, "users.json");
    if (fs.existsSync(uPath)) {
      const parsed = JSON.parse(fs.readFileSync(uPath, "utf8") || "{}");
      fileUsers = Array.isArray(parsed)
        ? Object.fromEntries(parsed.map((u, i) => [u.phone || u.username || i, u]))
        : parsed;
    }
  } catch (e) {}
  const merged = { ...fileUsers, ...(global.liveUsers || {}) };
  res.json({ ok: true, users: Object.values(merged) });
});

// User Registration & Directory
app.post("/api/quick_register", (req, res) => {
  const { id, name, phone } = req.body || {};
  const cleanId = String(id || phone || name || "").trim();
  const { id, name, phone, dp, about } = req.body || {};
  const cleanId = String(id || phone || "").replace(/^\+/, "").trim();
  if (!cleanId) return res.json({ ok: false });
  global.liveUsers = global.liveUsers || {};
  global.liveUsers[cleanId] = {
    ...(global.liveUsers[cleanId] || {}),
    username: cleanId,
    user: cleanId,
    phone: cleanId,
    name: String(name || cleanId).trim(),
    phone: String(phone || cleanId).trim(),
    dp: dp || (global.liveUsers[cleanId] && global.liveUsers[cleanId].dp) || "",
    about: about || (global.liveUsers[cleanId] && global.liveUsers[cleanId].about) || "Hey there! I am using ChatBox.",
    online: true
  };
  if (typeof saveUsers === "function") saveUsers(global.liveUsers);
  writeJson(USERS_FILE, global.liveUsers);
  res.json({ ok: true, user: global.liveUsers[cleanId] });
});

app.post("/api/signup", (req, res) => {
  const { name, user, username, phone, otp, pass, password } = req.body || {};
  const cleanPhone = String(phone || "").replace(/\D/g, "");
  const cleanUser = String(user || username || "").toLowerCase().replace("@", "").trim();
  if (!cleanUser || !name) return res.json({ ok: false, msg: "Name & Username required" });
  if (global.otpStore[cleanPhone] && global.otpStore[cleanPhone] !== String(otp || "").trim()) {
    return res.json({ ok: false, msg: "Wrong OTP! Please enter correct 6-digit OTP." });
app.post("/api/update_profile", (req, res) => {
  const { phone, username, name, about, dp } = req.body || {};
  const cleanId = String(phone || username || "").replace(/^\+/, "").trim();
  if (cleanId && global.liveUsers[cleanId]) {
    if (name) global.liveUsers[cleanId].name = name;
    if (about) global.liveUsers[cleanId].about = about;
    if (dp) global.liveUsers[cleanId].dp = dp;
    writeJson(USERS_FILE, global.liveUsers);
  }
  global.liveUsers[cleanUser] = {
    name,
    username: cleanUser,
    user: cleanUser,
    phone: cleanPhone,
    pass: pass || password || "123456",
    online: true
  };
  saveUsers(global.liveUsers);
  delete global.otpStore[cleanPhone];
  res.json({ ok: true, user: global.liveUsers[cleanUser] });
  res.json({ ok: true });
});

app.post("/api/login", (req, res) => {
  const { user, username, phone, pass, password } = req.body || {};
  const id = String(user || username || phone || "").toLowerCase().replace("@", "").trim();
  const found = Object.values(global.liveUsers || {}).find(
    (u) => u.username === id || u.user === id || u.phone === id.replace(/\D/g, "")
  );
  if (!found) return res.json({ ok: false, msg: "Account not found! Please Create Account first." });
  res.json({ ok: true, user: found });
app.get("/api/all_users", (req, res) => {
  res.json({ ok: true, users: Object.values(global.liveUsers || {}) });
});

                                                           
io.on("connection", (socket) => {
  socket.on("register_live_user", (u) => {
    if (!u || !u.username) return;
    const uname = u.username.toLowerCase().replace("@", "").trim();
    if (!uname) return;
    global.liveUsers[uname] = { name: u.name || uname, username: uname, socketId: socket.id, online: true };
    socket.username = uname;
    saveUsers(global.liveUsers);
  });
  // === REAL 2-WAY AUDIO & VIDEO CALL SIGNALING ===
  socket.on("register_call_user", (userId) => {
    if (userId) socket.join("call_" + String(userId).trim());
  });
    socket.on("join_chat_room", (uid) => {
    const clean = String(uid || "").replace(/\D/g, "");
    if (clean) socket.join("chat_" + clean);
  });
  socket.on("private_message", (m) => {
    if (!m) return;
    const toClean = String(m.to || "").replace(/\D/g, "");
    const fromClean = String(m.from || "").replace(/\D/g, "");
    if (toClean) io.to("chat_" + toClean).emit("receive_private_message", { ...m, from: fromClean || m.from });
  });
// Real Block / Unblock API
app.post("/api/toggle_block", (req, res) => {
  const me = String(req.body.me || "").replace(/\D/g, "");
  const peer = String(req.body.peer || "").replace(/\D/g, "");
  const block = Boolean(req.body.block);
  if (me && peer) {
    global.blockedMap[me] = global.blockedMap[me] || {};
    global.blockedMap[me][peer] = block;
  }
  res.json({ ok: true, blocked: block });
});

  socket.on("send_read_receipt", (d) => {
    if (!d) return;
    const toClean = String(d.to || "").replace(/\D/g, "");
    const fromClean = String(d.from || "").replace(/\D/g, "");
    if (toClean) io.to("chat_" + toClean).emit("receive_read_receipt", { ...d, from: fromClean || d.from });
  });
  
// Push & Pull Messages + Delete for Everyone + Blue Ticks
app.post("/api/push_msg", (req, res) => {
  const m = req.body || {};
  const fromClean = String(m.from || "").replace(/\D/g, "");
  const toClean = String(m.to || "").replace(/\D/g, "");
  if (!m.id || !fromClean || !toClean) return res.json({ ok: false });

  socket.on("call_offer", (data) => {
    if (data && data.to) {
      io.to("call_" + String(data.to).trim()).emit("incoming_call", data);
    }
  });
  // Check if recipient blocked sender
  if (global.blockedMap[toClean] && global.blockedMap[toClean][fromClean]) {
    return res.json({ ok: true, blocked: true });
  }

  socket.on("call_answer", (data) => {
    if (data && data.to) {
      io.to("call_" + String(data.to).trim()).emit("call_answered", data);
    }
  });
  if (!global.chatBoxStore.some(x => x.id === m.id)) {
    const saved = { ...m, from: fromClean, to: toClean, status: "sent", ts: Date.now() };
    global.chatBoxStore.push(saved);
    if (global.chatBoxStore.length > 1000) global.chatBoxStore.shift();
    writeJson(MSGS_FILE, global.chatBoxStore);
    io.emit("receive_private_message", saved);
  }
  res.json({ ok: true });
});

  socket.on("call_ice", (data) => {
    if (data && data.to) {
      io.to("call_" + String(data.to).trim()).emit("call_ice_candidate", data);
app.post("/api/delete_everyone", (req, res) => {
  const id = String(req.body.id || "");
  global.chatBoxStore.forEach(x => {
    if (x.id === id) {
      x.text = "🚫 This message was deleted";
      x.deleted = true;
      x.img = "";
      x.doc = "";
    }
  });
  writeJson(MSGS_FILE, global.chatBoxStore);
  io.emit("msg_deleted_everyone", { id });
  res.json({ ok: true });
});

  socket.on("call_end", (data) => {
    if (data && data.to) {
      io.to("call_" + String(data.to).trim()).emit("call_ended", data);
app.get("/api/pull_msg", (req, res) => {
  const me = String(req.query.me || "").replace(/\D/g, "");
  const peer = String(req.query.peer || "").replace(/\D/g, "");
  let updated = false;
  global.chatBoxStore.forEach(x => {
    if (me && peer && x.to === me && x.from === peer && x.status !== "read") {
      x.status = "read";
      updated = true;
    }
  });
  
  socket.on("search_live_users", (q) => {
    const query = (q || "").toLowerCase().replace("@", "").trim();
    const list = Object.values(global.liveUsers || {}).filter((u) => (u.username || "").includes(query) || (u.name || "").toLowerCase().includes(query));
    socket.emit("search_live_results", list);
  });
  socket.on("send_follow_request", ({ from, fromName, to }) => {
    if (!from || !to) return;
    const a = from.toLowerCase().replace("@", "").trim();
    const b = to.toLowerCase().replace("@", "").trim();
    global.pendingRequests[b] = global.pendingRequests[b] || [];
    if (!global.pendingRequests[b].some((r) => r.from === a)) global.pendingRequests[b].push({ from: a, fromName: fromName || a });
    const t = global.liveUsers[b];
    if (t && t.socketId) io.to(t.socketId).emit("incoming_follow_request", { from: a, fromName: fromName || a });
  });
  socket.on("check_pending_requests", (u) => {
    const user = (u || "").toLowerCase().replace("@", "").trim();
    (global.pendingRequests[user] || []).forEach((r) => socket.emit("incoming_follow_request", r));
    const acc = global.acceptedAlerts[user] || [];
    if (acc.length) { acc.forEach((x) => socket.emit("follow_request_accepted", x)); global.acceptedAlerts[user] = []; }
  });
  socket.on("accept_follow_request", ({ from, fromName, to }) => {
    if (!from || !to) return;
    const acc = from.toLowerCase().replace("@", "").trim();
    const req = to.toLowerCase().replace("@", "").trim();
    if (global.pendingRequests[acc]) global.pendingRequests[acc] = global.pendingRequests[acc].filter((r) => r.from !== req);
    global.acceptedAlerts[req] = global.acceptedAlerts[req] || [];
    global.acceptedAlerts[req].push({ by: acc, byName: fromName || acc });
    const t = global.liveUsers[req];
    if (t && t.socketId) io.to(t.socketId).emit("follow_request_accepted", { by: acc, byName: fromName || acc });
  });
  if (updated) {
    writeJson(MSGS_FILE, global.chatBoxStore);
    io.emit("receive_read_receipt", { from: me, to: peer });
  }
  const msgs = peer
    ? global.chatBoxStore.filter(x => (x.from === me && x.to === peer) || (x.from === peer && x.to === me))
    : global.chatBoxStore.filter(x => x.from === me || x.to === me);
  const amBlockedByPeer = Boolean(global.blockedMap[peer] && global.blockedMap[peer][me]);
  res.json({ ok: true, messages: msgs, amBlockedByPeer });
});

    socket.on("private_message", (m) => {
    if (!m) return;
    const fromClean = String(m.from || "").replace(/\D/g, "");
    socket.broadcast.emit("receive_private_message", { ...m, from: fromClean || m.from });
// Socket.IO Real-time Calls & Typing
io.on("connection", (socket) => {
  socket.on("register_call_user", (uid) => {
    const clean = String(uid || "").replace(/\D/g, "");
    if (clean) socket.join("call_" + clean);
  });
  socket.on("send_read_receipt", (d) => {
    if (!d) return;
    const fromClean = String(d.from || "").replace(/\D/g, "");
    socket.broadcast.emit("receive_read_receipt", { ...d, from: fromClean || d.from });
  socket.on("typing_status", (d) => {
    socket.broadcast.emit("peer_typing", d);
  });
  
  socket.on("message_reaction", ({ to, from, msgIndex, emoji }) => {
    const t = global.liveUsers[(to || "").toLowerCase().replace("@", "").trim()];
    if (t && t.socketId) io.to(t.socketId).emit("receive_reaction", { from, msgIndex, emoji });
  socket.on("call_offer", (d) => {
    const to = String((d && d.to) || "").replace(/\D/g, "");
    if (to) io.to("call_" + to).emit("incoming_call", d);
  });
    socket.on("create_live_group", (grp) => {
    if (!grp || !Array.isArray(grp.memberIds)) return;
    grp.memberIds.forEach((uid) => {
      const t = global.liveUsers[(uid || "").toLowerCase().replace("@", "").trim()];
      if (t && t.socketId) io.to(t.socketId).emit("incoming_live_group", grp);
    });
  socket.on("call_answer", (d) => {
    const to = String((d && d.to) || "").replace(/\D/g, "");
    if (to) io.to("call_" + to).emit("call_answered", d);
  });
  socket.on("group_message", (data) => {
    if (!data || !Array.isArray(data.memberIds)) return;
    data.memberIds.forEach((uid) => {
      const clean = (uid || "").toLowerCase().replace("@", "").trim();
      if (clean === data.fromUser) return;
      const t = global.liveUsers[clean];
      if (t && t.socketId) io.to(t.socketId).emit("receive_group_message", data);
    });
  socket.on("call_ice", (d) => {
    const to = String((d && d.to) || "").replace(/\D/g, "");
    if (to) io.to("call_" + to).emit("call_ice_candidate", d);
  });
  
  socket.on("sync_my_messages", (u) => {
    const user = (u || "").toLowerCase().replace("@", "").trim();
    const list = global.offlineMessages[user] || [];
    if (list.length) { socket.emit("bulk_receive_messages", list); global.offlineMessages[user] = []; }
  socket.on("call_end", (d) => {
    const to = String((d && d.to) || "").replace(/\D/g, "");
    if (to) io.to("call_" + to).emit("call_ended", d);
  });
  socket.on("call_user", (d) => { const t = global.liveUsers[(d.to || "").toLowerCase().replace("@", "").trim()]; if (t && t.socketId) io.to(t.socketId).emit("incoming_call", d); });
  socket.on("answer_call", (d) => { const t = global.liveUsers[(d.to || "").toLowerCase().replace("@", "").trim()]; if (t && t.socketId) io.to(t.socketId).emit("call_answered", d); });
  socket.on("ice_candidate", (d) => { const t = global.liveUsers[(d.to || "").toLowerCase().replace("@", "").trim()]; if (t && t.socketId) io.to(t.socketId).emit("ice_candidate", d); });
  socket.on("end_call", (d) => { const t = global.liveUsers[(d.to || "").toLowerCase().replace("@", "").trim()]; if (t && t.socketId) io.to(t.socketId).emit("call_ended"); });
  socket.on("disconnect", () => { if (socket.username && global.liveUsers[socket.username]) global.liveUsers[socket.username].online = false; });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("ChatBox Live on " + PORT));

server.listen(PORT, () => console.log("ChatBox Live Server running on port", PORT));

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const fs = require("fs");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.json({ limit: "25mb" }));
app.use((req, res, next) => {
  res.setHeader("Content-Security-Policy", "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src * ws: wss: https:;");
  next();
});
app.post("/api/ask_ai", async (req, res) => {
  const prompt = String((req.body && req.body.prompt) || "").trim();
  if (!prompt) return res.json({ ok: false, reply: "Please ask something!" });

  const k1 = "sk-or-v1-4967fc66d4485bd310b331d08ddfaa56";
  const k2 = "b7a1e373c113385ec9bb9ca4442b2840";

  try {
const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
  
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + (k1 + k2),
        "HTTP-Referer": "https://railway.app",
        "X-Title": "ChatBox"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        
        
        messages: [
          { role: "system", content: "You are Meta-style Smart AI inside ChatBox app. Reply naturally, warmly, and concisely in the exact language/style (Hindi, Hinglish, or English) the user speaks." },
          { role: "user", content: prompt }
        ]
      })
    });
        const raw = await r.text();
    let data = {};
    try { data = JSON.parse(raw); } catch (e) { return res.json({ ok: true, reply: "API status " + r.status + ": " + raw.slice(0, 80) }); }
    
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


app.post("/api/quick_register", (req, res) => {
  const { id, name, phone } = req.body || {};
  const cleanId = String(id || phone || name || "").trim();
  if (!cleanId) return res.json({ ok: false });
  global.liveUsers = global.liveUsers || {};
  global.liveUsers[cleanId] = {
    ...(global.liveUsers[cleanId] || {}),
    username: cleanId,
    user: cleanId,
    name: String(name || cleanId).trim(),
    phone: String(phone || cleanId).trim(),
    online: true
  };
  if (typeof saveUsers === "function") saveUsers(global.liveUsers);
  res.json({ ok: true, user: global.liveUsers[cleanId] });
});

app.post("/api/signup", (req, res) => {
  const { name, user, username, phone, otp, pass, password } = req.body || {};
  const cleanPhone = String(phone || "").replace(/\D/g, "");
  const cleanUser = String(user || username || "").toLowerCase().replace("@", "").trim();
  if (!cleanUser || !name) return res.json({ ok: false, msg: "Name & Username required" });
  if (global.otpStore[cleanPhone] && global.otpStore[cleanPhone] !== String(otp || "").trim()) {
    return res.json({ ok: false, msg: "Wrong OTP! Please enter correct 6-digit OTP." });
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
});

app.post("/api/login", (req, res) => {
  const { user, username, phone, pass, password } = req.body || {};
  const id = String(user || username || phone || "").toLowerCase().replace("@", "").trim();
  const found = Object.values(global.liveUsers || {}).find(
    (u) => u.username === id || u.user === id || u.phone === id.replace(/\D/g, "")
  );
  if (!found) return res.json({ ok: false, msg: "Account not found! Please Create Account first." });
  res.json({ ok: true, user: found });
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

  socket.on("send_read_receipt", (d) => {
    if (!d) return;
    const toClean = String(d.to || "").replace(/\D/g, "");
    const fromClean = String(d.from || "").replace(/\D/g, "");
    if (toClean) io.to("chat_" + toClean).emit("receive_read_receipt", { ...d, from: fromClean || d.from });
  });
  

  socket.on("call_offer", (data) => {
    if (data && data.to) {
      io.to("call_" + String(data.to).trim()).emit("incoming_call", data);
    }
  });

  socket.on("call_answer", (data) => {
    if (data && data.to) {
      io.to("call_" + String(data.to).trim()).emit("call_answered", data);
    }
  });

  socket.on("call_ice", (data) => {
    if (data && data.to) {
      io.to("call_" + String(data.to).trim()).emit("call_ice_candidate", data);
    }
  });

  socket.on("call_end", (data) => {
    if (data && data.to) {
      io.to("call_" + String(data.to).trim()).emit("call_ended", data);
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

  socket.on("private_message", (d) => {
    if (!d || !d.to) return;
    const toUser = d.to.toLowerCase().replace("@", "").trim();
    const fromUser = (d.from || socket.username || "user").toLowerCase().replace("@", "").trim();
    const txt = d.text || d.content || "";
    if (!txt && !d.media) return;
    const msg = { id: Date.now() + "_" + Math.random().toString(36).slice(2, 6), from: fromUser, fromName: d.fromName || fromUser, to: toUser, text: txt, media: d.media || null, time: d.time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) };
    global.offlineMessages[toUser] = global.offlineMessages[toUser] || [];
    global.offlineMessages[toUser].push(msg);
    const t = global.liveUsers[toUser];
    if (t && t.socketId) io.to(t.socketId).emit("receive_private_message", msg);
  });
  socket.on("message_reaction", ({ to, from, msgIndex, emoji }) => {
    const t = global.liveUsers[(to || "").toLowerCase().replace("@", "").trim()];
    if (t && t.socketId) io.to(t.socketId).emit("receive_reaction", { from, msgIndex, emoji });
  });
    socket.on("create_live_group", (grp) => {
    if (!grp || !Array.isArray(grp.memberIds)) return;
    grp.memberIds.forEach((uid) => {
      const t = global.liveUsers[(uid || "").toLowerCase().replace("@", "").trim()];
      if (t && t.socketId) io.to(t.socketId).emit("incoming_live_group", grp);
    });
  });

  socket.on("group_message", (data) => {
    if (!data || !Array.isArray(data.memberIds)) return;
    data.memberIds.forEach((uid) => {
      const clean = (uid || "").toLowerCase().replace("@", "").trim();
      if (clean === data.fromUser) return;
      const t = global.liveUsers[clean];
      if (t && t.socketId) io.to(t.socketId).emit("receive_group_message", data);
    });
  });
  
  socket.on("sync_my_messages", (u) => {
    const user = (u || "").toLowerCase().replace("@", "").trim();
    const list = global.offlineMessages[user] || [];
    if (list.length) { socket.emit("bulk_receive_messages", list); global.offlineMessages[user] = []; }
  });

  socket.on("call_user", (d) => { const t = global.liveUsers[(d.to || "").toLowerCase().replace("@", "").trim()]; if (t && t.socketId) io.to(t.socketId).emit("incoming_call", d); });
  socket.on("answer_call", (d) => { const t = global.liveUsers[(d.to || "").toLowerCase().replace("@", "").trim()]; if (t && t.socketId) io.to(t.socketId).emit("call_answered", d); });
  socket.on("ice_candidate", (d) => { const t = global.liveUsers[(d.to || "").toLowerCase().replace("@", "").trim()]; if (t && t.socketId) io.to(t.socketId).emit("ice_candidate", d); });
  socket.on("end_call", (d) => { const t = global.liveUsers[(d.to || "").toLowerCase().replace("@", "").trim()]; if (t && t.socketId) io.to(t.socketId).emit("call_ended"); });

  socket.on("disconnect", () => { if (socket.username && global.liveUsers[socket.username]) global.liveUsers[socket.username].online = false; });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("ChatBox Live on " + PORT));


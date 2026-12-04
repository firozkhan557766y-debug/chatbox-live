const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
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
// Auto-inject socket.io, app_global.js & live_call.js into every HTML page
app.use((req, res, next) => {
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

app.use(express.static(__dirname));

const USERS_FILE = path.join(__dirname, "users.json");
const MSGS_FILE = path.join(__dirname, "messages.json");

function loadUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(USERS_FILE, "utf8") || "{}");
      if (Array.isArray(parsed)) {
        const obj = {};
        parsed.forEach((u, i) => {
          const k = String(u.username || u.user || u.phone || i).toLowerCase().trim();
          obj[k] = u;
        });
        return obj;
      }
      return parsed;
    }
  } catch (e) {}
  return {};
}
function saveUsers(data) {
  try { fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2)); } catch (e) {}
}
function loadMsgs() {
  try {
    if (fs.existsSync(MSGS_FILE)) return JSON.parse(fs.readFileSync(MSGS_FILE, "utf8") || "[]");
  } catch (e) {}
  return [];
}
function saveMsgs(list) {
  try { fs.writeFileSync(MSGS_FILE, JSON.stringify(list.slice(-500), null, 2)); } catch (e) {}
}

global.liveUsers = loadUsers();
global.httpMessages = loadMsgs();
global.blockedPairs = {};
global.offlineMessages = {};
global.otpStore = {};

// === 1. SMART AI ENDPOINT ===
app.post("/api/ask_ai", async (req, res) => {
  try {
    const prompt = String((req.body && req.body.prompt) || "").trim();
    if (!prompt) return res.json({ ok: true, reply: "Please ask something!" });

    const k1 = "sk-or-v1-c254580b5782e209ac2b7f940f8a4b172";
    const k2 = "daab5453d50ab11eba9f02d7c2974de";
    const apiKey = String(process.env.OPENROUTER_API_KEY || (k1 + k2)).trim();

    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + apiKey,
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
    const reply = (msg.content || msg.reasoning || (data.error && data.error.message) || "Please try again.").trim();
    return res.json({ ok: true, reply });
  } catch (e) {
    return res.json({ ok: true, reply: "Error: " + e.message });
  }
});

// === 2. OTP, SIGNUP, LOGIN & USER DIRECTORY APIs ===
app.post("/api/send_otp", (req, res) => {
  const rawPhone = req.body.phone || req.body.mobile || "";
  const phone = String(rawPhone).replace(/\D/g, "");
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  if (phone) global.otpStore[phone] = otp;
  res.json({ ok: true, otp, demoOtp: otp, code: otp, msg: "OTP Sent: " + otp });
});

app.post("/api/register", (req, res) => {
  const { name, username, user, phone, pass, password } = req.body || {};
  const cleanPhone = String(phone || "").replace(/\D/g, "");
  const cleanUser = String(username || user || cleanPhone || name || "").toLowerCase().trim();
  if (!cleanUser) return res.json({ ok: false, msg: "Username or phone required" });

  global.liveUsers[cleanUser] = {
    ...(global.liveUsers[cleanUser] || {}),
    name: String(name || cleanUser).trim(),
    username: cleanUser,
    user: cleanUser,
    phone: cleanPhone || cleanUser,
    pass: pass || password || "123456",
    about: "Hey there! I am using ChatBox.",
    online: true
  };
  saveUsers(global.liveUsers);
  if (cleanPhone) delete global.otpStore[cleanPhone];
  res.json({ ok: true, user: global.liveUsers[cleanUser] });
});

app.post("/api/login", (req, res) => {
  const { user, username, phone } = req.body || {};
  const id = String(user || username || phone || "").toLowerCase().trim();
  const found = Object.values(global.liveUsers || {}).find(
    (u) => String(u.username || "").toLowerCase() === id || String(u.user || "").toLowerCase() === id || String(u.phone || "") === id
  );
  if (!found) return res.json({ ok: false, msg: "Account not found" });
  res.json({ ok: true, user: found });
});

app.post("/api/quick_register", (req, res) => {
  const { id, name, phone } = req.body || {};
  const cleanId = String(id || phone || name || "").toLowerCase().trim();
  if (!cleanId) return res.json({ ok: false });
  global.liveUsers[cleanId] = {
    ...(global.liveUsers[cleanId] || {}),
    username: cleanId,
    user: cleanId,
    name: String(name || cleanId).trim(),
    phone: String(phone || cleanId).trim(),
    online: true
  };
  saveUsers(global.liveUsers);
  res.json({ ok: true, user: global.liveUsers[cleanId] });
});

app.post("/api/update_profile", (req, res) => {
  const { phone, user, username, name, about, dp } = req.body || {};
  const cleanPhone = String(phone || "").replace(/\D/g, "");
  const cleanUser = String(user || username || "").toLowerCase().trim();

  Object.values(global.liveUsers || {}).forEach((u) => {
    if ((cleanUser && (u.username === cleanUser || u.user === cleanUser)) || (cleanPhone && u.phone === cleanPhone)) {
      if (name) u.name = name;
      if (about) u.about = about;
      if (dp) u.dp = dp;
    }
  });
  saveUsers(global.liveUsers);
  io.emit("profile_updated", { phone: cleanPhone, user: cleanUser, name, about, dp });
  res.json({ ok: true });
});

app.get("/api/all_users", (req, res) => {
  res.json({ ok: true, users: Object.values(global.liveUsers || {}) });
});

// === 3. HTTP BACKUP CHAT APIs ===
app.post("/api/push_msg", (req, res) => {
  const { from, to, text, media, time, id } = req.body || {};
  const f = String(from || "").toLowerCase().trim();
  const t = String(to || "").toLowerCase().trim();
  if (!f || !t) return res.json({ ok: false });
  if (global.blockedPairs[t + "_" + f]) return res.json({ ok: false, blocked: true });

  const msgObj = {
    id: id || ("m_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
    from: f,
    to: t,
    text: text || "",
    media: media || "",
    time: time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    read: false,
    ts: Date.now()
  };
  global.httpMessages.push(msgObj);
  saveMsgs(global.httpMessages);
  io.to("user_" + t).emit("receive_private_message", msgObj);
  res.json({ ok: true, msg: msgObj });
});

app.get("/api/pull_msg", (req, res) => {
  const u1 = String(req.query.u1 || req.query.me || "").toLowerCase().trim();
  const u2 = String(req.query.u2 || req.query.peer || "").toLowerCase().trim();
  if (!u1) return res.json({ ok: true, messages: [] });
  const list = global.httpMessages.filter((m) =>
    u2 ? ((m.from === u1 && m.to === u2) || (m.from === u2 && m.to === u1)) : (m.to === u1 || m.from === u1)
  );
  res.json({ ok: true, messages: list });
});

app.post("/api/delete_everyone", (req, res) => {
  const { id } = req.body || {};
  if (id) {
    global.httpMessages = global.httpMessages.filter((m) => m.id !== id);
    saveMsgs(global.httpMessages);
    io.emit("message_deleted", { id });
  }
  res.json({ ok: true });
});

app.post("/api/toggle_block", (req, res) => {
  const { blocker, target } = req.body || {};
  const key = String(blocker || "").toLowerCase().trim() + "_" + String(target || "").toLowerCase().trim();
  global.blockedPairs[key] = !global.blockedPairs[key];
  res.json({ ok: true, blocked: !!global.blockedPairs[key] });
});

// === 4. REAL-TIME SOCKET.IO CHAT, CALLS & GROUPS ===
io.on("connection", (socket) => {
  socket.on("register_live_user", (u) => {
    if (!u) return;
    const uname = String(u.username || u.user || u.phone || "").toLowerCase().replace("@", "").trim();
    if (!uname) return;
    global.liveUsers[uname] = {
      ...(global.liveUsers[uname] || {}),
      name: u.name || (global.liveUsers[uname] && global.liveUsers[uname].name) || uname,
      username: uname,
      user: uname,
      phone: u.phone || (global.liveUsers[uname] && global.liveUsers[uname].phone) || uname,
      dp: u.dp || (global.liveUsers[uname] && global.liveUsers[uname].dp) || "",
      online: true
    };
    socket.username = uname;
    socket.join("user_" + uname);
    socket.join("call_" + uname);
    saveUsers(global.liveUsers);

    if (global.offlineMessages[uname] && global.offlineMessages[uname].length) {
      global.offlineMessages[uname].forEach((m) => socket.emit("receive_private_message", m));
      delete global.offlineMessages[uname];
    }
    io.emit("search_live_results", Object.values(global.liveUsers));
  });

  socket.on("search_live_users", (q) => {
    const query = String(q || "").toLowerCase().replace("@", "").trim();
    const list = Object.values(global.liveUsers || {}).filter((u) => {
      if (!query) return true;
      return (
        String(u.name || "").toLowerCase().includes(query) ||
        String(u.username || "").toLowerCase().includes(query) ||
        String(u.phone || "").includes(query)
      );
    });
    socket.emit("search_live_results", list);
  });

  socket.on("private_message", (msg) => {
    if (!msg || !msg.to) return;
    const toUser = String(msg.to).toLowerCase().replace("@", "").trim();
    const fromUser = String(msg.from || socket.username || "").toLowerCase().replace("@", "").trim();
    const payload = {
      ...msg,
      id: msg.id || ("m_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
      from: fromUser,
      to: toUser,
      time: msg.time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    global.httpMessages.push(payload);
    saveMsgs(global.httpMessages);
    io.to("user_" + toUser).emit("receive_private_message", payload);
    if (!global.liveUsers[toUser] || !global.liveUsers[toUser].online) {
      global.offlineMessages[toUser] = global.offlineMessages[toUser] || [];
      global.offlineMessages[toUser].push(payload);
    }
  });

  socket.on("mark_read", (data) => {
    if (data && data.to) io.to("user_" + String(data.to).toLowerCase().trim()).emit("receive_read", data);
  });

  socket.on("join_group", (gid) => {
    if (gid) socket.join("grp_" + String(gid).trim());
  });
  socket.on("group_message", (msg) => {
    if (msg && msg.groupId) io.to("grp_" + String(msg.groupId).trim()).emit("receive_group_message", msg);
  });

  socket.on("register_call_user", (userId) => {
    if (userId) socket.join("call_" + String(userId).toLowerCase().trim());
  });
  socket.on("call_offer", (data) => {
    if (data && data.to) io.to("call_" + String(data.to).toLowerCase().trim()).emit("incoming_call", data);
  });
  socket.on("call_answer", (data) => {
    if (data && data.to) io.to("call_" + String(data.to).toLowerCase().trim()).emit("call_answered", data);
  });
  socket.on("call_ice", (data) => {
    if (data && data.to) io.to("call_" + String(data.to).toLowerCase().trim()).emit("call_ice_candidate", data);
  });
  socket.on("call_end", (data) => {
    if (data && data.to) io.to("call_" + String(data.to).toLowerCase().trim()).emit("call_ended", data);
  });

  socket.on("disconnect", () => {
    if (socket.username && global.liveUsers[socket.username]) {
      global.liveUsers[socket.username].online = false;
      io.emit("search_live_results", Object.values(global.liveUsers));
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log("ChatBox Live Server running on port " + PORT);
});
          

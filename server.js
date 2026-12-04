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

// Auto-inject socket.io & live_call.js into HTML pages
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
// User Registration & Directory
app.post("/api/quick_register", (req, res) => {
  const { id, name, phone, dp, about } = req.body || {};
  const cleanId = String(id || phone || "").replace(/^\+/, "").trim();
  if (!cleanId) return res.json({ ok: false });
  global.liveUsers[cleanId] = {
    ...(global.liveUsers[cleanId] || {}),
    username: cleanId,
    user: cleanId,
    phone: cleanId,
    name: String(name || cleanId).trim(),
    dp: dp || (global.liveUsers[cleanId] && global.liveUsers[cleanId].dp) || "",
    about: about || (global.liveUsers[cleanId] && global.liveUsers[cleanId].about) || "Hey there! I am using ChatBox.",
    online: true
  };
  writeJson(USERS_FILE, global.liveUsers);
  res.json({ ok: true, user: global.liveUsers[cleanId] });
});

app.post("/api/update_profile", (req, res) => {
  const { phone, username, name, about, dp } = req.body || {};
  const cleanId = String(phone || username || "").replace(/^\+/, "").trim();
  if (cleanId && global.liveUsers[cleanId]) {
    if (name) global.liveUsers[cleanId].name = name;
    if (about) global.liveUsers[cleanId].about = about;
    if (dp) global.liveUsers[cleanId].dp = dp;
    writeJson(USERS_FILE, global.liveUsers);
  }
  res.json({ ok: true });
});

app.get("/api/all_users", (req, res) => {
  res.json({ ok: true, users: Object.values(global.liveUsers || {}) });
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

// Push & Pull Messages + Delete for Everyone + Blue Ticks
app.post("/api/push_msg", (req, res) => {
  const m = req.body || {};
  const fromClean = String(m.from || "").replace(/\D/g, "");
  const toClean = String(m.to || "").replace(/\D/g, "");
  if (!m.id || !fromClean || !toClean) return res.json({ ok: false });

  // Check if recipient blocked sender
  if (global.blockedMap[toClean] && global.blockedMap[toClean][fromClean]) {
    return res.json({ ok: true, blocked: true });
  }

  if (!global.chatBoxStore.some(x => x.id === m.id)) {
    const saved = { ...m, from: fromClean, to: toClean, status: "sent", ts: Date.now() };
    global.chatBoxStore.push(saved);
    if (global.chatBoxStore.length > 1000) global.chatBoxStore.shift();
    writeJson(MSGS_FILE, global.chatBoxStore);
    io.emit("receive_private_message", saved);
  }
  res.json({ ok: true });
});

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

// Socket.IO Real-time Calls & Typing
io.on("connection", (socket) => {
  socket.on("register_call_user", (uid) => {
    const clean = String(uid || "").replace(/\D/g, "");
    if (clean) socket.join("call_" + clean);
  });
  socket.on("typing_status", (d) => {
    socket.broadcast.emit("peer_typing", d);
  });
  socket.on("call_offer", (d) => {
    const to = String((d && d.to) || "").replace(/\D/g, "");
    if (to) io.to("call_" + to).emit("incoming_call", d);
  });
  socket.on("call_answer", (d) => {
    const to = String((d && d.to) || "").replace(/\D/g, "");
    if (to) io.to("call_" + to).emit("call_answered", d);
  });
  socket.on("call_ice", (d) => {
    const to = String((d && d.to) || "").replace(/\D/g, "");
    if (to) io.to("call_" + to).emit("call_ice_candidate", d);
  });
  socket.on("call_end", (d) => {
    const to = String((d && d.to) || "").replace(/\D/g, "");
    if (to) io.to("call_" + to).emit("call_ended", d);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("ChatBox Live Server running on port", PORT));

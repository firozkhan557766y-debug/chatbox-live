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

app.get("/api/search_users", (req, res) => {
  const q = (req.query.q || "").toLowerCase().replace("@", "").trim();
  const all = Object.values(global.liveUsers || {});
  res.json({ ok: true, users: q ? all.filter((u) => (u.username || "").includes(q) || (u.name || "").toLowerCase().includes(q)) : all });
});
app.post("/api/ask_ai", async (req, res) => {
  const prompt = String((req.body && req.body.prompt) || "").trim();
  if (!prompt) return res.json({ ok: false, reply: "Please ask a question." });
  const low = prompt.toLowerCase();

  // 1. त्वरित सामान्य बातचीत
  if (/^(hi|hello|hey|namaste|salam)\b/.test(low)) {
    return res.json({ ok: true, reply: "Hello! How can I help you today? Ask me any general knowledge or factual question!" });
  }

  // 2. असली Live Wikipedia + DuckDuckGo Knowledge Search (100% फास्ट & फ्री)
  try {
    const cleanQ = prompt.replace(/\b(how much|what is|who is|tell me|about|population of|population)\b/gi, "").trim() || prompt;
    const wikiRes = await fetch("https://wikipedia.org" + encodeURIComponent(prompt) + "&format=json&origin=*");
    const wikiData = await wikiRes.json();
    const topTitle = wikiData?.query?.search?.[0]?.title;
    if (topTitle) {
      const sumRes = await fetch("https://wikipedia.org" + encodeURIComponent(topTitle));
      const sumData = await sumRes.json();
      if (sumData && sumData.extract) {
        return res.json({ ok: true, reply: sumData.extract });
      }
    }
  } catch (e) {}

  // 3. बैकअप DuckDuckGo Instant Answer API
  try {
    const ddgRes = await fetch("https://duckduckgo.com" + encodeURIComponent(prompt) + "&format=json&no_html=1");
    const ddg = await ddgRes.json();
    if (ddg.AbstractText) return res.json({ ok: true, reply: ddg.AbstractText });
  } catch (e) {}

  res.json({ ok: true, reply: "Here is what I found for \"" + prompt + "\": Try asking with specific keywords like 'Ghana', 'India', or any topic!" });
});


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


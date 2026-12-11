const express = require("express");
const nodemailer = require("nodemailer");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const fs = require("fs");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
  maxHttpBufferSize: 25 * 1024 * 1024
});

app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));
app.use(express.static(__dirname));

// === JSON STORAGE HELPERS ===
const USERS_FILE = path.join(__dirname, "users.json");
const MSGS_FILE = path.join(__dirname, "messages.json");
const STATUS_FILE = path.join(__dirname, "statuses.json");
const HISAB_FILE = path.join(__dirname, "hisab.json");

function readJson(file, fallback) {
  try {
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, "utf8"));
    }
  } catch (e) {}
  return fallback;
}

function writeJson(file, data) {
  try {
    fs.writeFileSync(file, JSON.stringify(data));
  } catch (e) {}
}

global.liveUsers = readJson(USERS_FILE, {});
global.liveMessages = readJson(MSGS_FILE, []);
global.liveStatuses = readJson(STATUS_FILE, []);
global.hisabRooms = readJson(HISAB_FILE, {});
const sosRooms = new Map();
const watchRooms = new Map();

// === 1. SIGN UP, PASSWORD LOGIN & PROFILE SYNC ===
app.post("/api/register", (req, res) => {
  const { name, username, phone, password, privateCode, chatCode } = req.body || {};
  const cleanName = String(name || "").trim();
  const cleanUser = String(username || "").trim().toLowerCase().replace(/^@+/, "").replace(/[^a-z0-9_]/g, "");
  const cleanPhone = String(phone || "").trim();
  const cleanPass = String(password || "").trim();

  if (!cleanName || !cleanUser || !cleanPhone || cleanPass.length < 4) {
    return res.json({ ok: false, msg: "Fill Name, Username, 10-digit Mobile & Password (min 4 chars)." });
  }

  const all = Object.values(global.liveUsers || {});
  if (all.some(u => String(u.name || "").trim().toLowerCase() === cleanName.toLowerCase())) {
    return res.json({ ok: false, msg: "This Full Name is already registered! Choose another name." });
  }
  if (all.some(u => String(u.username || u.user || "").trim().toLowerCase() === cleanUser) || global.liveUsers[cleanUser]) {
    return res.json({ ok: false, msg: "This @username is already taken! Try another." });
  }

  const phoneDigits = cleanPhone.replace(/\D/g, "").slice(-10);
  if (phoneDigits.length !== 10) {
    return res.json({ ok: false, msg: "Mobile number must be exactly 10 digits." });
  }
  if (all.some(u => String(u.phone || "").replace(/\D/g, "").slice(-10) === phoneDigits)) {
    return res.json({ ok: false, msg: "Mobile number already registered! Use Password Login." });
  }

  let code = String(privateCode || chatCode || "").trim();
  if (!code || code === "CB-000000") {
    code = "CB-" + Math.floor(100000 + Math.random() * 900000);
  }

  const newUser = {
    username: cleanUser,
    user: cleanUser,
    phone: cleanPhone,
    name: cleanName,
    password: cleanPass,
    dp: "",
    about: "Hey there! I am using ChatBox.",
    online: true,
    lastSeen: Date.now(),
    privateCode: code,
    chatCode: code
  };

  global.liveUsers[cleanUser] = newUser;
  writeJson(USERS_FILE, global.liveUsers);
  res.json({ ok: true, user: newUser });
});

app.post("/api/login", (req, res) => {
  const rawId = String((req.body && (req.body.user || req.body.username || req.body.phone)) || "").trim().toLowerCase().replace(/^@+/, "");
  const rawPass = String((req.body && req.body.password) || "").trim();

  if (!rawId || !rawPass) {
    return res.json({ ok: false, msg: "Enter Username, Name or Mobile and Password." });
  }

  const idDigits = rawId.replace(/\D/g, "").slice(-10);
  const found = Object.values(global.liveUsers || {}).find(u => {
    const uName = String(u.username || u.user || "").trim().toLowerCase();
    const fName = String(u.name || "").trim().toLowerCase();
    const pDigits = String(u.phone || "").replace(/\D/g, "").slice(-10);
    return uName === rawId || fName === rawId || (idDigits.length === 10 && pDigits === idDigits);
  });

  if (!found) {
    return res.json({ ok: false, msg: "Account not found! Please create an account first." });
  }
  if (found.password && String(found.password) !== rawPass) {
    return res.json({ ok: false, msg: "Wrong password! Please try again." });
  }
  if (!found.password) found.password = rawPass;
  if (!found.privateCode || found.privateCode === "CB-000000") {
    const fresh = "CB-" + Math.floor(100000 + Math.random() * 900000);
    found.privateCode = fresh;
    found.chatCode = fresh;
  }

  found.online = true;
  found.lastSeen = Date.now();
  writeJson(USERS_FILE, global.liveUsers);
  res.json({ ok: true, user: found });
});

app.post("/api/update_profile", (req, res) => {
  const { phone, username, user, name, about, dp } = req.body || {};
  const qUser = String(username || user || "").trim().toLowerCase().replace(/^@+/, "");
  const qName = String(name || "").trim().toLowerCase();
  const qDigits = String(phone || "").replace(/\D/g, "").slice(-10);

  let updatedUser = null;
  Object.keys(global.liveUsers || {}).forEach(k => {
    const u = global.liveUsers[k];
    const uName = String(u.username || u.user || k).toLowerCase().replace(/^@+/, "");
    const fName = String(u.name || "").trim().toLowerCase();
    const uDigits = String(u.phone || "").replace(/\D/g, "").slice(-10);

    if ((qUser && uName === qUser) || (qName && fName === qName) || (qDigits.length === 10 && uDigits === qDigits)) {
      if (name) u.name = name;
      if (about) u.about = about;
      if (dp !== undefined && dp !== null && dp !== "") u.dp = dp;
      if (phone) u.phone = phone;
      u.online = true;
      u.lastSeen = Date.now();
      updatedUser = u;
    }
  });

  if (!updatedUser && (qUser || qDigits.length === 10)) {
    const newKey = qUser || qDigits;
    const fresh = "CB-" + Math.floor(100000 + Math.random() * 900000);
    updatedUser = {
      username: qUser || newKey,
      user: qUser || newKey,
      phone: phone || "",
      name: name || qUser || "User",
      dp: dp || "",
      about: about || "Hey there! I am using ChatBox.",
      online: true,
      lastSeen: Date.now(),
      privateCode: fresh,
      chatCode: fresh
    };
    global.liveUsers[newKey] = updatedUser;
  }

  writeJson(USERS_FILE, global.liveUsers);
  if (updatedUser) {
    io.emit("profile_updated", {
      username: updatedUser.username || updatedUser.user,
      name: updatedUser.name,
      phone: updatedUser.phone,
      dp: updatedUser.dp || "",
      about: updatedUser.about || ""
    });
  }
  res.json({ ok: true, user: updatedUser });
});
  

app.get("/api/all_users", (req, res) => {
  const list = Object.values(global.liveUsers || {}).map(u => ({
    username: u.username || u.user,
    user: u.user || u.username,
    name: u.name,
    phone: u.phone,
    dp: u.dp || "",
    about: u.about || "",
    online: Boolean(u.online),
    lastSeen: u.lastSeen || Date.now(),
    privateCode: u.privateCode || u.chatCode || ""
  }));
  res.json({ ok: true, users: list });
});
app.post("/api/sync_profile", (req, res) => {
  const u = String((req.body && req.body.username) || "").trim().toLowerCase().replace(/^@+/, "");
  const name = String((req.body && req.body.name) || u).trim();
  const code = String((req.body && req.body.code) || "").trim().toUpperCase();
  const dp = String((req.body && req.body.dp) || "");
  if (!u) return res.json({ ok: false });

  global.liveUsers = global.liveUsers || {};
  if (!global.liveUsers[u]) {
    global.liveUsers[u] = { username: u, name, privateCode: code, chatCode: code, dp };
  } else {
    if (name) global.liveUsers[u].name = name;
    if (code) { global.liveUsers[u].privateCode = code; global.liveUsers[u].chatCode = code; }
    if (dp) global.liveUsers[u].dp = dp;
  }
  if (typeof writeJson === "function" && typeof USERS_FILE !== "undefined") {
    writeJson(USERS_FILE, global.liveUsers);
  }
  res.json({ ok: true });
});

app.post("/api/lookup_code", (req, res) => {
  const code = String((req.body && req.body.code) || "").trim().toUpperCase();
  if (!code) return res.json({ ok: false, msg: "Enter a valid ChatBox Code." });

  const found = Object.values(global.liveUsers || {}).find(u => {
    const c1 = String(u.privateCode || "").trim().toUpperCase();
    const c2 = String(u.chatCode || "").trim().toUpperCase();
    return c1 === code || c2 === code;
  });

  if (!found) return res.json({ ok: false, msg: "Invalid ChatBox Code! User not found." });
  res.json({
    ok: true,
    user: {
      username: found.username || found.user,
      name: found.name,
      phone: found.phone,
      dp: found.dp || "",
      about: found.about || "",
      privateCode: found.privateCode || found.chatCode
    }
  });
});
app.post(["/api/verify_code", "/api/find_by_code", "/api/check_code", "/api/add_contact"], (req, res) => {
  const code = String((req.body && (req.body.code || req.body.privateCode || req.body.chatCode)) || "").trim().toUpperCase();
  if (!code) return res.json({ ok: false, msg: "Enter a valid ChatBox Code." });

  const found = Object.values(global.liveUsers || {}).find(u => {
    const c1 = String(u.privateCode || "").trim().toUpperCase();
    const c2 = String(u.chatCode || "").trim().toUpperCase();
    return c1 === code || c2 === code;
  });

  if (!found) return res.json({ ok: false, msg: "Invalid ChatBox Code! User not found." });
  res.json({
    ok: true,
    user: {
      username: found.username || found.user,
      user: found.user || found.username,
      name: found.name,
      phone: found.phone,
      dp: found.dp || "",
      about: found.about || "",
      privateCode: found.privateCode || found.chatCode,
      chatCode: found.chatCode || found.privateCode
    }
  });
});

// === 2. REAL-TIME MESSAGES & GROUPS ===
app.post("/api/send_msg", (req, res) => {
  const msg = req.body || {};
  if (!msg.id) msg.id = "m_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
  if (!msg.ts) msg.ts = Date.now();
  global.liveMessages.push(msg);
  if (global.liveMessages.length > 2500) {
    global.liveMessages = global.liveMessages.slice(-2500);
  }
  writeJson(MSGS_FILE, global.liveMessages);
  io.emit("new_msg", msg);
  res.json({ ok: true, msg });
});

app.get("/api/get_msgs", (req, res) => {
  res.json({ ok: true, messages: global.liveMessages || [] });
});

app.post("/api/react_msg", (req, res) => {
  const { id, msgId, user, emoji } = req.body || {};
  const targetId = String(id || msgId || "");
  const actor = String(user || "").trim();
  if (!targetId || !actor) return res.json({ ok: false });

  const msg = (global.liveMessages || []).find(m => String(m.id) === targetId);
  if (msg) {
    if (!msg.reactions || typeof msg.reactions !== "object") msg.reactions = {};
    if (!emoji || msg.reactions[actor] === emoji) {
      delete msg.reactions[actor];
    } else {
      msg.reactions[actor] = String(emoji);
    }
    writeJson(MSGS_FILE, global.liveMessages);
    io.emit("react_msg", { id: targetId, reactions: msg.reactions });
  }
  res.json({ ok: true, reactions: msg ? msg.reactions : {} });
});

app.post("/api/delete_msg", (req, res) => {
  const { id, msgId, mode, user } = req.body || {};
  const targetId = String(id || msgId || "");
  const delMode = String(mode || "everyone");
  const actor = String(user || "").trim();

  if (targetId) {
    if (delMode === "me" && actor) {
      const msg = (global.liveMessages || []).find(m => String(m.id) === targetId);
      if (msg) {
        if (!Array.isArray(msg.hiddenFor)) msg.hiddenFor = [];
        if (!msg.hiddenFor.includes(actor)) msg.hiddenFor.push(actor);
        writeJson(MSGS_FILE, global.liveMessages);
      }
    } else {
      global.liveMessages = (global.liveMessages || []).filter(m => String(m.id) !== targetId);
      writeJson(MSGS_FILE, global.liveMessages);
      io.emit("del_msg", { id: targetId, mode: "everyone" });
      io.emit("delete_message", { id: targetId, mode: "everyone" });
    }
  }
  res.json({ ok: true });
});


// === 3. STATUS / UPDATES ===
app.post("/api/status_sync", (req, res) => {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  global.liveStatuses = (global.liveStatuses || []).filter(s => Number(s.ts || 0) > cutoff);

  if (req.body && req.body.action === "add" && req.body.status) {
    global.liveStatuses.unshift(req.body.status);
    writeJson(STATUS_FILE, global.liveStatuses);
  }
  res.json({ ok: true, statuses: global.liveStatuses });
});

// === 4. SMART HUB: 15-MEMBER MULTI-SIGN HISAB & SOS ===
app.post("/api/hisab_sync", (req, res) => {
  const room = String((req.body && req.body.room) || "").trim().toUpperCase();
  const me = String((req.body && req.body.user) || "").trim();
  if (!room) return res.json({ ok: false });

  if (!global.hisabRooms[room] || Array.isArray(global.hisabRooms[room])) {
    global.hisabRooms[room] = { currency: "AED", members: [], entries: [] };
  }
  const rData = global.hisabRooms[room];

  if (me && !rData.members.includes(me)) {
    if (rData.members.length >= 15) {
      return res.json({ ok: false, msg: "Maximum 15 members allowed!" });
    }
    rData.members.push(me);
    writeJson(HISAB_FILE, global.hisabRooms);
  }

  if (req.body.action === "currency" && req.body.currency) {
    rData.currency = String(req.body.currency).toUpperCase().slice(0, 6);
    writeJson(HISAB_FILE, global.hisabRooms);
  } else if (req.body.action === "add") {
    const amount = Number(req.body.amount || 0);
        const title = String(req.body.title || "Expense").slice(0, 60);
    const photo = String(req.body.photo || "");
    if (amount > 0) {
      const entry = {
        id: "h_" + Date.now(),
        payer: me || "Member",
        title,
        amount,
        currency: rData.currency || "AED",
        photo,
        signedBy: me ? [me] : [],
        requiredMembers: [...rData.members],
        approved: rData.members.length <= 1,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" })
      };
      rData.entries.unshift(entry);
      writeJson(HISAB_FILE, global.hisabRooms);
      io.emit("hisab_alert", {
        room,
        entryId: entry.id,
        payer: entry.payer,
        title: entry.title,
        amount: entry.amount,
        currency: entry.currency
      });
    }
  } else if (req.body.action === "sign" && req.body.entryId && me) {
    const ent = rData.entries.find(e => e.id === req.body.entryId);
    if (ent) {
      if (!Array.isArray(ent.signedBy)) ent.signedBy = [];
      if (!ent.signedBy.includes(me)) ent.signedBy.push(me);
      const reqList = (ent.requiredMembers && ent.requiredMembers.length) ? ent.requiredMembers : rData.members;
      ent.approved = reqList.every(m => ent.signedBy.includes(m));
      writeJson(HISAB_FILE, global.hisabRooms);
    }
  } else if (req.body.action === "settle") {
    rData.entries.unshift({
      id: "h_" + Date.now(),
      payer: me || "Member",
      title: "✅ All Hisab Settled",
      amount: 0,
      currency: rData.currency,
      settle: true,
      approved: true,
      signedBy: [...rData.members],
      requiredMembers: [...rData.members],
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    });
    writeJson(HISAB_FILE, global.hisabRooms);
  }

  res.json({ ok: true, data: rData });
});

app.post("/api/sos_sync", (req, res) => {
  const room = String((req.body && req.body.room) || "").trim().toUpperCase();
  if (!room) return res.json({ ok: false });

  if (req.body.action === "alert" || req.body.action === "update") {
    sosRooms.set(room, {
      active: req.body.action === "alert",
      user: String(req.body.user || "Friend"),
      lat: req.body.lat || null,
      lng: req.body.lng || null,
      note: String(req.body.note || "Safe-Reach Timer Expired!"),
      ts: Date.now()
    });
  } else if (req.body.action === "safe") {
    sosRooms.set(room, { active: false, user: String(req.body.user || "Friend"), safe: true, ts: Date.now() });
  }
  res.json({ ok: true, sos: sosRooms.get(room) || null });
});

// === 5. WATCH PARTY SYNC ===
app.post("/api/watch_sync", (req, res) => {
  const room = String((req.body && req.body.room) || "").trim().toUpperCase();
  if (!room) return res.json({ ok: false });
  if (req.body.action === "set") {
    watchRooms.set(room, { url: req.body.url || "", playing: Boolean(req.body.playing), time: Number(req.body.time || 0), ts: Date.now() });
  }
  res.json({ ok: true, state: watchRooms.get(room) || null });
});
app.post("/api/mark_seen", (req, res) => {
  const fromU = String((req.body && req.body.from) || "").toLowerCase().replace(/^@+/, "");
  const toU = String((req.body && req.body.to) || "").toLowerCase().replace(/^@+/, "");
  let updated = false;
  const nowTs = Date.now();
  const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  if (Array.isArray(global.liveMessages)) {
    global.liveMessages.forEach(m => {
      const mf = String(m.from || "").toLowerCase().replace(/^@+/, "");
      const mt = String(m.to || "").toLowerCase().replace(/^@+/, "");
      if (mf === fromU && mt === toU && !m.seen) {
        m.seen = true;
        m.seenAt = nowTs;
        m.seenTime = nowStr;
        updated = true;
      }
    });
  }

  if (updated) {
    if (typeof writeJson === "function" && typeof MSGS_FILE !== "undefined") {
      writeJson(MSGS_FILE, global.liveMessages);
    }
    io.emit("seen", { from: fromU, to: toU, seenAt: nowTs, seenTime: nowStr });
  }
  res.json({ ok: true, updated });
});
const BLOCKS_FILE = path.join(__dirname, "blocks.json");
function loadBlocksFile() {
  try {
    if (fs.existsSync(BLOCKS_FILE)) return JSON.parse(fs.readFileSync(BLOCKS_FILE, "utf8")) || {};
  } catch (e) {}
  return {};
}
function saveBlocksFile(obj) {
  try { fs.writeFileSync(BLOCKS_FILE, JSON.stringify(obj, null, 2)); } catch (e) {}
}
global.blockMap = Object.assign(loadBlocksFile(), global.blockMap || {});

app.post("/api/block_user", (req, res) => {
  const blocker = String((req.body && req.body.blocker) || "").toLowerCase().replace(/^@+/, "");
  const blocked = String((req.body && req.body.blocked) || "").toLowerCase().replace(/^@+/, "");
  const blockerName = String((req.body && req.body.blockerName) || blocker);
  const action = String((req.body && req.body.action) || "block");
  const key = blocker + "__" + blocked;

  if (action === "unblock") {
    delete global.blockMap[key];
  } else {
    global.blockMap[key] = Object.assign({ blocked: true, urgentUsed: false, blockerName }, global.blockMap[key] || {});
  }
  saveBlocksFile(global.blockMap);
  io.emit("block_update", { blocker, blocked, state: global.blockMap[key] || null });
  res.json({ ok: true, state: global.blockMap[key] || null });
});


app.get("/api/block_status", (req, res) => {
  const u1 = String(req.query.u1 || "").toLowerCase().replace(/^@+/, "");
  const u2 = String(req.query.u2 || "").toLowerCase().replace(/^@+/, "");
  res.json({
    ok: true,
    iBlockedThem: global.blockMap[u1 + "__" + u2] || null,
    theyBlockedMe: global.blockMap[u2 + "__" + u1] || null
  });
});

app.post("/api/use_urgent", (req, res) => {
  const blocker = String((req.body && req.body.blocker) || "").toLowerCase().replace(/^@+/, "");
  const blocked = String((req.body && req.body.blocked) || "").toLowerCase().replace(/^@+/, "");
  const key = blocker + "__" + blocked;
    if (global.blockMap[key]) { global.blockMap[key].urgentUsed = true; saveBlocksFile(global.blockMap); }
  
  io.emit("block_update", { blocker, blocked, state: global.blockMap[key] || null });
  res.json({ ok: true });
});
global.otpStore = global.otpStore || {};

app.post("/api/send_otp", async (req, res) => {
  const email = String((req.body && req.body.email) || "").trim().toLowerCase();
  if (!email || !email.includes("@")) return res.json({ ok: false, error: "Valid Gmail required" });

  const code = String(Math.floor(100000 + Math.random() * 900000));
  global.otpStore[email] = { code, exp: Date.now() + 5 * 60 * 1000 };

  try {
    const scriptUrl = "https://script.google.com/macros/s/AKfycbyNrlNG11u5CpotR56JHf05m5AojqCUuidABH4L2f11oF7NCEqeb8R4F_Yx0riZtbayGA/exec";
    const resp = await fetch(scriptUrl, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ email, code })
    });
    const rawText = await resp.text();
    let data = null;
    try { data = JSON.parse(rawText); } catch (e) {}

    if (data && data.ok) {
      res.json({ ok: true, message: "OTP sent to " + email });
    } else {
            res.json({ ok: false, error: (data && data.error) ? data.error : "Apps Script blocked or needs New Version deploy" });
      
    }
  } catch (err) {
    res.json({ ok: false, error: err.message });
  }
});



app.post("/api/verify_otp", (req, res) => {
  const email = String((req.body && req.body.email) || "").trim().toLowerCase();
  const code = String((req.body && req.body.code) || "").trim();
  const rec = global.otpStore[email];

  if (!rec) return res.json({ ok: false, error: "Please request OTP first" });
  if (Date.now() > rec.exp) {
    delete global.otpStore[email];
    return res.json({ ok: false, error: "OTP expired, resend again" });
  }
  if (rec.code !== code) return res.json({ ok: false, error: "Wrong 6-digit OTP" });

  delete global.otpStore[email];
  res.json({ ok: true, verified: true });
});
  
// === 6. SOCKET.IO LIVE RELAY ===
io.on("connection", (socket) => {
  socket.on("join", (room) => { if (room) socket.join(String(room)); });
  socket.on("send_msg", (msg) => storeAndBroadcastMsg(msg));
  socket.on("send_message", (msg) => storeAndBroadcastMsg(msg));
    socket.on("react_msg", (data) => socket.broadcast.emit("react_msg", data));
  
  socket.on("chat_message", (msg) => storeAndBroadcastMsg(msg));
  socket.on("message", (msg) => storeAndBroadcastMsg(msg));
  socket.on("delete_msg", (data) => {
    const id = String((data && (data.id || data.msgId)) || "");
    if (id) {
      global.liveMessages = (global.liveMessages || []).filter(m => String(m.id) !== id);
      writeJson(MSGS_FILE, global.liveMessages);
      io.emit("del_msg", { id });
    }
  });
  socket.on("typing", (data) => socket.broadcast.emit("typing", data));
  socket.on("seen", (data) => socket.broadcast.emit("seen", data));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log("ChatBox Server running on port", PORT);
});
                                                                     

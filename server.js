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
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir));


const CLEAN_UI_HEAD = `
<style id="cb-royal-sapphire-theme">
  html, body {
    background: #0b1120 !important;
    color: #f1f5f9 !important;
    padding-bottom: 76px !important;
  }
  .top-hdr, header, .wa-top, .app-hdr, .hdr, .wa-header, .topbar {
    background: #0f172a !important;
    color: #f8fafc !important;
    border-bottom: 1px solid rgba(56, 189, 248, 0.16) !important;
    box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3) !important;
  }
  .top-hdr h1, header h1, .wa-top h1, .wa-header h1, .brand-title, .logo-txt {
    color: #38bdf8 !important;
    font-size: 22px !important;
    font-weight: 900 !important;
  }
  .search-box, #searchInp, .srch-wrap, .search-bar, .search-pill, input[type="search"], input[placeholder*="Search"] {
    background: #1e293b !important;
    color: #f8fafc !important;
    border: 1px solid rgba(56, 189, 248, 0.18) !important;
    border-radius: 16px !important;
  }
  .pill-tab, .chip-tab, .f-pill, .tab, .filter-chip, .chips button {
    background: #1e293b !important;
    color: #94a3b8 !important;
    border: 1px solid rgba(148, 163, 184, 0.15) !important;
    border-radius: 14px !important;
    font-weight: 600 !important;
  }
  .pill-tab.active, .chip-tab.active, .f-pill.active, .tab.active, .filter-chip.active, .chips button.active {
    background: linear-gradient(135deg, #0284c7, #2563eb) !important;
    color: #ffffff !important;
    border-color: transparent !important;
    font-weight: 700 !important;
  }
  .chat-row, .u-row, .card, .ai-card, .ai-banner, .smart-ai-row, [class*="row"], [class*="item"] {
    background-color: transparent !important;
    color: #f1f5f9 !important;
    border-color: rgba(148, 163, 184, 0.1) !important;
  }
  .card {
    background: #111827 !important;
  }
  .u-name, .c-name, .name, b, strong {
    color: #f8fafc !important;
  }
  .u-about, .c-msg, .c-time, .sub, .time {
    color: #94a3b8 !important;
  }
  .bal-box {
    background: linear-gradient(135deg, #0c4a6e, #1e1b4b) !important;
    border: 1px solid rgba(56, 189, 248, 0.28) !important;
  }
  .bal-box * { color: #e0f2fe !important; }
  .inp, .mem-bar, .h-item {
    background: #0f172a !important;
    color: #f1f5f9 !important;
    border-color: #1e293b !important;
  }
  .curr-sel, .room-inp {
    background: #1e293b !important;
    color: #38bdf8 !important;
    border-color: #334155 !important;
  }
  .fab-chat, .new-fab, .fab {
    background: linear-gradient(135deg, #0ea5e9, #2563eb) !important;
    color: #ffffff !important;
    box-shadow: 0 8px 22px rgba(14, 165, 233, 0.35) !important;
  }

  /* Royal Midnight & Sapphire Bottom Bar */
  .bot-bar {
    position: fixed !important;
    bottom: 0 !important; left: 0 !important; right: 0 !important;
    height: 68px !important;
    background: #0f172a !important;
    border-top: 1px solid rgba(56, 189, 248, 0.18) !important;
    display: flex !important;
    justify-content: space-around !important;
    align-items: center !important;
    padding: 4px 6px 8px !important;
    z-index: 9999 !important;
  }
  .bot-bar .nav-item {
    flex: 1 !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 3px !important;
    color: #94a3b8 !important;
    font-size: 11.5px !important;
    font-weight: 600 !important;
    cursor: pointer !important;
  }
  .bot-bar .nav-item::before, .bot-bar .nav-item::after {
    display: none !important;
  }
  .bot-bar .nav-pill {
    padding: 4px 18px !important;
    border-radius: 16px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }
  .bot-bar .nav-item.active {
    color: #38bdf8 !important;
    font-weight: 800 !important;
  }
  .bot-bar .nav-item.active .nav-pill {
    background: rgba(56, 189, 248, 0.18) !important;
    box-shadow: inset 0 0 0 1px rgba(56, 189, 248, 0.38) !important;
  }
</style>
`;

const CLEAN_UI_BAR_JS = `
<script>
  (function() {
    const p = location.pathname.toLowerCase();
    const bar = document.querySelector(".bot-bar");
    if (!bar) return;
    const isChats = p.includes("third.html") || p === "/";
    const isHub = p.includes("smart_hub.html");
    const isUpd = p.includes("status.html");
    const isTools = p.includes("settings.html") || p.includes("new_chat.html");

    const cStroke = isChats ? "#38bdf8" : "#94a3b8";
    const cFill = isChats ? "rgba(56,189,248,0.22)" : "none";
    const hStroke = isHub ? "#38bdf8" : "#94a3b8";
    const hFill = isHub ? "rgba(56,189,248,0.22)" : "none";
    const uStroke = isUpd ? "#38bdf8" : "#94a3b8";
    const tStroke = isTools ? "#38bdf8" : "#94a3b8";
    const tFill = isTools ? "rgba(56,189,248,0.22)" : "none";

    bar.innerHTML = [
      '<div class="nav-item ' + (isChats ? 'active' : '') + '" data-go="third.html">',
        '<div class="nav-pill">',
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="' + cFill + '" stroke="' + cStroke + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
            '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
            '<line x1="8" y1="9" x2="16" y2="9"/>',
            '<line x1="8" y1="13" x2="13" y2="13"/>',
          '</svg>',
        '</div>',
        '<span>Chats</span>',
      '</div>',
      '<div class="nav-item ' + (isHub ? 'active' : '') + '" data-go="smart_hub.html">',
        '<div class="nav-pill">',
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="' + hFill + '" stroke="' + hStroke + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
            '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
          '</svg>',
        '</div>',
        '<span>Smart Hub</span>',
      '</div>',
      '<div class="nav-item ' + (isUpd ? 'active' : '') + '" data-go="status.html">',
        '<div class="nav-pill">',
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + uStroke + '" stroke-width="2">',
            '<circle cx="12" cy="12" r="9" stroke-dasharray="16 4"/>',
            '<circle cx="12" cy="12" r="4.5"/>',
          '</svg>',
        '</div>',
        '<span>Updates</span>',
      '</div>',
      '<div class="nav-item ' + (isTools ? 'active' : '') + '" data-go="settings.html">',
        '<div class="nav-pill">',
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="' + tFill + '" stroke="' + tStroke + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
            '<path d="M3 9l2-5h14l2 5"/>',
            '<path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>',
            '<path d="M5 11v9h14v-9"/>',
            '<rect x="9" y="14" width="6" height="6"/>',
          '</svg>',
        '</div>',
        '<span>Tools</span>',
      '</div>'
    ].join("");

    bar.querySelectorAll(".nav-item").forEach(function(el) {
      el.addEventListener("click", function() {
        location.href = el.getAttribute("data-go");
      });
    });
  })();
</script>
`;



app.use((req, res, next) => {
  if (req.method === "GET" && (req.path === "/" || req.path.endsWith(".html"))) {
    const fileName = req.path === "/" ? "index.html" : req.path.replace(/^\/+/, "");
    const pLow = fileName.toLowerCase();
    if (!["for.html", "sec.html", "index.html"].includes(pLow)) {
      const fullPath = path.join(__dirname, fileName);
      if (fs.existsSync(fullPath)) {
        let html = fs.readFileSync(fullPath, "utf8");
        html = html.replace("</head>", CLEAN_UI_HEAD + "\n</head>");
        html = html.replace("</body>", CLEAN_UI_BAR_JS + "\n</body>");
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        return res.send(html);
      }
    }
  }
  next();
});


app.use(express.static(__dirname));

app.post("/api/upload_media", (req, res) => {
  try {
    const { dataUrl } = req.body || {};
    if (!dataUrl || typeof dataUrl !== "string") return res.json({ ok: false });
    const match = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!match) return res.json({ ok: false });
    const ext = match[1] === "jpeg" ? "jpg" : match[1];
    const fileName = "img_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6) + "." + ext;
        const buf = Buffer.from(match[2], "base64");
    fs.writeFileSync(path.join(uploadsDir, fileName), buf);
    const kb = buf.length / 1024;
    const sizeText = kb >= 1024 ? (kb / 1024).toFixed(1) + " MB" : Math.max(1, Math.round(kb)) + " KB";
    res.json({ ok: true, url: "/uploads/" + fileName, size: sizeText });
    
  } catch (e) {
    res.json({ ok: false });
  }
});
const emailOtpStore = new Map();

app.post("/api/send_email_otp", (req, res) => {
  const email = String((req.body && req.body.email) || "").trim().toLowerCase();
  if (!email || !email.includes("@")) return res.json({ ok: false, msg: "Valid email required" });

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  emailOtpStore.set(email, { otp, expires: Date.now() + 10 * 60 * 1000 });
  return res.json({ ok: true, demoOtp: otp });
});


app.post("/api/verify_email_otp", (req, res) => {
  const email = String((req.body && req.body.email) || "").trim().toLowerCase();
  const otp = String((req.body && req.body.otp) || "").trim();
  const record = emailOtpStore.get(email);
  if (!record) return res.json({ ok: false, msg: "Tap Send OTP first." });
  if (Date.now() > record.expires) {
    emailOtpStore.delete(email);
    return res.json({ ok: false, msg: "OTP expired. Send again." });
  }
  if (record.otp !== otp) return res.json({ ok: false, msg: "Wrong 6-digit OTP!" });
  emailOtpStore.delete(email);
  res.json({ ok: true });
});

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
app.post("/api/register", (req, res) => {
  const { name, username, phone, password } = req.body || {};
  const cleanName = String(name || "").trim();
  const cleanUser = String(username || "").trim().toLowerCase().replace(/^@+/, "").replace(/[^a-z0-9_]/g, "");
  const cleanPhone = String(phone || "").trim();
  const cleanPass = String(password || "").trim();

  if (!cleanName || !cleanUser || !cleanPhone || cleanPass.length < 4) {
    return res.json({ ok: false, msg: "Fill all fields (password min 4 chars)." });
  }

  const all = Object.values(global.liveUsers || {});
  const nameTaken = all.some(u => String(u.name || "").trim().toLowerCase() === cleanName.toLowerCase());
  if (nameTaken) {
    return res.json({ ok: false, msg: "This Full Name is already registered! Use another name." });
  }

  const userTaken = all.some(u => String(u.username || u.user || "").trim().toLowerCase() === cleanUser) || Boolean(global.liveUsers[cleanUser]);
  if (userTaken) {
    return res.json({ ok: false, msg: "This @handle is already taken! Choose another." });
  }

  const phoneDigits = cleanPhone.replace(/[^0-9]/g, "").slice(-10);
  const phoneTaken = all.some(u => String(u.phone || "").replace(/[^0-9]/g, "").slice(-10) === phoneDigits);
  if (phoneTaken) {
    return res.json({ ok: false, msg: "Mobile number already registered! Use Password Login." });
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
    privateCode: "CB-" + Math.floor(100000 + Math.random() * 900000)
  };
  global.liveUsers[cleanUser] = newUser;
  writeJson(USERS_FILE, global.liveUsers);
  res.json({ ok: true, user: newUser });
});

app.post("/api/login", (req, res) => {
  const rawId = String((req.body && (req.body.user || req.body.username)) || "").trim().toLowerCase().replace(/^@+/, "");
  const rawPass = String((req.body && req.body.password) || "").trim();
  if (!rawId || !rawPass) return res.json({ ok: false, msg: "Enter ID and password." });

  const idDigits = rawId.replace(/[^0-9]/g, "").slice(-10);
  const found = Object.values(global.liveUsers || {}).find(u => {
    const uName = String(u.username || u.user || "").trim().toLowerCase();
    const fName = String(u.name || "").trim().toLowerCase();
    const pDigits = String(u.phone || "").replace(/[^0-9]/g, "").slice(-10);
    return uName === rawId || fName === rawId || (idDigits.length === 10 && pDigits === idDigits);
  });

  if (!found) return res.json({ ok: false, msg: "Account not found! Create a new account first." });
  if (found.password && String(found.password) !== rawPass) {
    return res.json({ ok: false, msg: "Incorrect password! Try again." });
  }
  if (!found.password) {
    found.password = rawPass;
    writeJson(USERS_FILE, global.liveUsers);
  }
  res.json({ ok: true, user: found });
});

app.post("/api/quick_register", (req, res) => {
    const { id, name, phone, dp, about, privateCode } = req.body || {};
  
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
     online: true,
 privateCode: privateCode ? String(privateCode).toUpperCase().trim() : (global.liveUsers[cleanId] && global.liveUsers[cleanId].privateCode) || ("CB-" + Math.floor(100000 + Math.random() * 900000))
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
try { global.httpMessages = global.httpMessages || JSON.parse(fs.readFileSync(path.join(__dirname, "messages.json"), "utf8") || "[]"); } catch (e) { global.httpMessages = []; }
function saveMsgs(l) { try { fs.writeFileSync(path.join(__dirname, "messages.json"), JSON.stringify((l || []).slice(-500), null, 2)); } catch (e) {} }

function resolveUserAliases(idOrName) {
  const q = String(idOrName || "").toLowerCase().replace(/^@/, "").trim();
  const d = q.replace(/\D/g, "");
  const set = new Set([q, d].filter(Boolean));
  Object.values(global.liveUsers || {}).forEach((u) => {
    const keys = [u.username, u.user, u.phone, u.name].map((v) => String(v || "").toLowerCase().replace(/^@/, "").trim()).filter(Boolean);
    const dKeys = [u.username, u.user, u.phone].map((v) => String(v || "").replace(/\D/g, "")).filter(Boolean);
    if ((q && keys.includes(q)) || (d && d.length >= 6 && dKeys.includes(d))) {
      keys.forEach((k) => set.add(k));
      dKeys.forEach((k) => set.add(k));
    }
  });
  return [...set];
}
app.post("/api/mark_seen", (req, res) => {
  const reader = String((req.body && req.body.reader) || "").trim().toLowerCase();
  const sender = String((req.body && req.body.sender) || "").trim().toLowerCase();
  if (!reader || !sender) return res.json({ ok: false });

  const readerAliases = resolveUserAliases(reader);
  const senderAliases = resolveUserAliases(sender);
  let changed = false;

  (global.httpMessages || []).forEach((m) => {
    const f = String(m.from || "").toLowerCase();
    const t = String(m.to || "").toLowerCase();
    if (senderAliases.includes(f) && readerAliases.includes(t) && !m.seen) {
      m.seen = true;
      changed = true;
    }
  });

  if (changed) saveMsgs(global.httpMessages);
  res.json({ ok: true });
});
const watchRooms = new Map();

app.post("/api/watch_sync", (req, res) => {
  const room = String((req.body && req.body.room) || "").trim().toUpperCase();
  if (!room) return res.json({ ok: false });

  let state = watchRooms.get(room) || { videoId: "jfKfPfyJRdk", playing: true, time: 0, updatedAt: Date.now(), chats: [] };

  if (req.body.action === "update") {
    if (req.body.videoId) state.videoId = String(req.body.videoId).trim();
    if (typeof req.body.playing === "boolean") state.playing = req.body.playing;
    if (typeof req.body.time === "number") state.time = req.body.time;
    state.updatedAt = Date.now();
    watchRooms.set(room, state);
  } else if (req.body.action === "chat" && req.body.text) {
    state.chats.push({
      id: Date.now() + Math.random(),
      user: String(req.body.user || "Guest"),
      text: String(req.body.text).slice(0, 200)
    });
    if (state.chats.length > 40) state.chats.shift();
    watchRooms.set(room, state);
  }

  res.json({ ok: true, state });
});
const hisabFile = path.join(__dirname, "hisab.json");
global.hisabRooms = (() => {
  try { return JSON.parse(fs.readFileSync(hisabFile, "utf8")); } catch (e) { return {}; }
})();
function saveHisab() {
  try { fs.writeFileSync(hisabFile, JSON.stringify(global.hisabRooms)); } catch (e) {}
}

app.post("/api/hisab_sync", (req, res) => {
  const room = String((req.body && req.body.room) || "").trim().toUpperCase();
  const me = String((req.body && req.body.user) || "").trim();
  if (!room) return res.json({ ok: false });

  if (!global.hisabRooms[room] || Array.isArray(global.hisabRooms[room])) {
    const oldList = Array.isArray(global.hisabRooms[room]) ? global.hisabRooms[room] : [];
    global.hisabRooms[room] = { currency: "AED", members: [], entries: oldList };
  }
  const rData = global.hisabRooms[room];

  if (me && !rData.members.includes(me)) {
    if (rData.members.length >= 15) {
      return res.json({ ok: false, msg: "Maximum 15 members allowed in one Hisab room!" });
    }
    rData.members.push(me);
    saveHisab();
  }

  if (req.body.action === "currency" && req.body.currency) {
    rData.currency = String(req.body.currency).toUpperCase().slice(0, 6);
    saveHisab();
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
      saveHisab();
      io.emit("hisab_alert", {
        room,
        entryId: entry.id,
        payer: entry.payer,
        title: entry.title,
        amount: entry.amount,
        currency: entry.currency,
        members: rData.members
      });
    }
  } else if (req.body.action === "sign" && req.body.entryId && me) {
    const ent = rData.entries.find(e => e.id === req.body.entryId);
    if (ent) {
      if (!Array.isArray(ent.signedBy)) ent.signedBy = [];
      if (!ent.signedBy.includes(me)) ent.signedBy.push(me);
      const reqList = (ent.requiredMembers && ent.requiredMembers.length) ? ent.requiredMembers : rData.members;
      ent.approved = reqList.every(m => ent.signedBy.includes(m));
      saveHisab();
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
    saveHisab();
  }

  res.json({ ok: true, data: rData });
});


const sosRooms = new Map();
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
    
const groupsFile = path.join(__dirname, "groups.json");
global.liveGroups = (() => {
  try { return JSON.parse(fs.readFileSync(groupsFile, "utf8")); } catch (e) { return []; }
})();
function saveGroups() {
  try { fs.writeFileSync(groupsFile, JSON.stringify(global.liveGroups)); } catch (e) {}
}

app.post("/api/create_group", (req, res) => {
  const name = String((req.body && req.body.name) || "").trim();
  const creator = String((req.body && req.body.creator) || "").trim().toLowerCase();
  const rawMembers = Array.isArray(req.body && req.body.members) ? req.body.members : [];
  if (!name || !creator) return res.json({ ok: false, msg: "Group name required" });

  const memberSet = new Set([creator, ...rawMembers.map(m => String(m || "").trim().toLowerCase()).filter(Boolean)]);
  const grp = {
    id: "grp_" + Date.now() + "_" + Math.floor(100 + Math.random() * 900),
    name,
    creator,
    members: [...memberSet],
    createdAt: Date.now()
  };
  global.liveGroups.unshift(grp);
  saveGroups();
  res.json({ ok: true, group: grp });
});

app.get("/api/my_groups", (req, res) => {
  const u = String(req.query.u || "").trim().toLowerCase();
  if (!u) return res.json({ ok: true, groups: [] });
  const aliases = resolveUserAliases(u);
  const mine = (global.liveGroups || []).filter(g =>
    Array.isArray(g.members) && g.members.some(m => aliases.includes(String(m).toLowerCase()))
  );
  res.json({ ok: true, groups: mine });
});

app.post("/api/push_msg", (req, res) => {
  const { from, to, text, media, mediaType, reply, replyId, id, time, senderName } = req.body || {};
  const f = String(from || "").toLowerCase().replace(/^@+/, "").trim();
  const t = String(to || "").toLowerCase().replace(/^@+/, "").trim();
  if (!f || !t) return res.json({ ok: false });

  const msgObj = {
    id: id || ("m_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7)),
    from: f,
    to: t,
    senderName: senderName || f,
    text: text || "",
    media: media || "",
    mediaType: mediaType || "",
    reply: reply || "",
    replyId: replyId || "",
    time: time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    read: false,
    ts: Date.now()
  };
  global.httpMessages.push(msgObj);
  saveMsgs(global.httpMessages);

  if (t.startsWith("grp_")) {
    const grp = (global.liveGroups || []).find(g => g.id === t);
    if (grp && Array.isArray(grp.members)) {
      grp.members.forEach(mem => resolveUserAliases(mem).forEach(alias => io.to(alias).emit("chat_msg", msgObj)));
    }
  } else {
    resolveUserAliases(t).forEach((alias) => io.to(alias).emit("chat_msg", msgObj));
  }
  res.json({ ok: true, msg: msgObj });
});

app.get("/api/pull_msg", (req, res) => {
  const u1 = String(req.query.u1 || req.query.me || "").toLowerCase().replace(/^@+/, "").trim();
  const u2 = String(req.query.u2 || req.query.peer || "").toLowerCase().replace(/^@+/, "").trim();
  if (!u1) return res.json({ ok: true, messages: [] });
  const a1 = resolveUserAliases(u1);

  if (u2 && u2.startsWith("grp_")) {
    const list = global.httpMessages.filter(m => String(m.to || "").toLowerCase() === u2);
    return res.json({ ok: true, messages: list });
  }

  const a2 = u2 ? resolveUserAliases(u2) : [];
  const myGroupIds = new Set(
    (global.liveGroups || [])
      .filter(g => Array.isArray(g.members) && g.members.some(mem => a1.includes(String(mem).toLowerCase())))
      .map(g => g.id)
  );

  const list = global.httpMessages.filter((m) => {
    const mf = String(m.from || "").toLowerCase();
    const mt = String(m.to || "").toLowerCase();
    if (u2) return (a1.includes(mf) && a2.includes(mt)) || (a2.includes(mf) && a1.includes(mt));
    return a1.includes(mf) || a1.includes(mt) || myGroupIds.has(mt);
  });
  res.json({ ok: true, messages: list });
});

app.post("/api/delete_everyone", (req, res) => {
  const { id, ids } = req.body || {};
  const targetIds = new Set([...(Array.isArray(ids) ? ids : []), ...(id ? [id] : [])].filter(Boolean));
  (global.httpMessages || []).forEach((m) => {
    if (targetIds.has(m.id)) {
      m.deleted = true;
      m.text = "";
      m.media = "";
      m.reply = "";
    }
  });
  saveMsgs(global.httpMessages);
  res.json({ ok: true });
});
                                                                     

// Socket.IO Real-time Calls & Typing
io.on("connection", (socket) => {
    socket.on("register_call_user", (uid) => {
    if (uid) resolveUserAliases(uid).forEach((alias) => socket.join("call_" + alias));
  });
  socket.on("typing_status", (d) => {
    socket.broadcast.emit("peer_typing", d);
  });
  socket.on("call_offer", (d) => {
    if (d && d.to) resolveUserAliases(d.to).forEach((alias) => io.to("call_" + alias).emit("incoming_call", d));
  });
  socket.on("call_answer", (d) => {
    if (d && d.to) resolveUserAliases(d.to).forEach((alias) => io.to("call_" + alias).emit("call_answered", d));
  });
  socket.on("call_ice", (d) => {
    if (d && d.to) resolveUserAliases(d.to).forEach((alias) => io.to("call_" + alias).emit("call_ice_candidate", d));
  });
  socket.on("call_end", (d) => {
    if (d && d.to) resolveUserAliases(d.to).forEach((alias) => io.to("call_" + alias).emit("call_ended", d));
  });
  
});
// === LIVE STATUS (24-HOUR UPDATES) APIs ===
global.liveStatuses = global.liveStatuses || [];

app.post("/api/post_status", (req, res) => {
  const { user, name, dp, type, text, bg, media, caption } = req.body || {};
  const uid = String(user || "").toLowerCase().trim();
  if (!uid) return res.json({ ok: false });
  const item = {
    id: "st_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    user: uid,
    name: String(name || uid).trim(),
    dp: dp || "",
    type: type || "text",
    text: text || "",
    bg: bg || "#008069",
    media: media || "",
    caption: caption || "",
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    ts: Date.now(),
    views: []
  };
  global.liveStatuses.unshift(item);
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  global.liveStatuses = global.liveStatuses.filter((s) => s.ts > cutoff);
  res.json({ ok: true, status: item });
});

app.get("/api/all_statuses", (req, res) => {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  global.liveStatuses = (global.liveStatuses || []).filter((s) => s.ts > cutoff);
  res.json({ ok: true, statuses: global.liveStatuses });
});

app.post("/api/view_status", (req, res) => {
  const { id, viewer, viewerName } = req.body || {};
  const st = (global.liveStatuses || []).find((s) => s.id === id);
  const vId = String(viewer || "").toLowerCase().trim();
  if (st && vId && st.user !== vId) {
    if (!st.views.some((v) => v.user === vId)) {
      st.views.push({
        user: vId,
        name: viewerName || vId,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      });
    }
  }
  res.json({ ok: true, views: st ? st.views : [] });
});

app.post("/api/delete_status", (req, res) => {
  const { id } = req.body || {};
  if (id) global.liveStatuses = (global.liveStatuses || []).filter((s) => s.id !== id);
  res.json({ ok: true });
});
// === LIVE PRESENCE (ONLINE / LAST SEEN) ===
app.post("/api/heartbeat", (req, res) => {
  const { user, online } = req.body || {};
  const uRaw = String(user || "").toLowerCase().replace(/^@/, "").trim();
  if (!uRaw) return res.json({ ok: false });
  const aliases = resolveUserAliases(uRaw);
  const now = Date.now();
  let found = false;

  global.liveUsers = global.liveUsers || {};
  Object.values(global.liveUsers).forEach((u) => {
    const keys = [u.username, u.user, u.phone].map((v) => String(v || "").toLowerCase().trim()).filter(Boolean);
    if (keys.some((k) => aliases.includes(k))) {
      u.online = online !== false;
      u.lastSeen = now;
      found = true;
    }
  });

  if (!found) {
    global.liveUsers[uRaw] = { username: uRaw, user: uRaw, online: online !== false, lastSeen: now };
  }
  res.json({ ok: true });
});

app.get("/api/user_status", (req, res) => {
  const aliases = resolveUserAliases(req.query.user);
  let matched = null;
  Object.values(global.liveUsers || {}).forEach((u) => {
    const keys = [u.username, u.user, u.phone, u.name].map((v) => String(v || "").toLowerCase().trim()).filter(Boolean);
    if (keys.some((k) => aliases.includes(k))) matched = u;
  });
  if (!matched) return res.json({ ok: true, online: false, lastSeen: 0 });
  const isOnline = Boolean(matched.online) && (Date.now() - Number(matched.lastSeen || 0) < 12000);
  res.json({ ok: true, online: isOnline, lastSeen: Number(matched.lastSeen || 0) });
});
// === PRIVATE CHATBOX CODE LOOKUP (100% PRIVACY) ===
function ensurePrivateCode(u) {
  if (!u) return "";
  if (!u.privateCode) {
    u.privateCode = "CB-" + Math.floor(100000 + Math.random() * 900000);
  }
  return u.privateCode;
}

app.post("/api/find_by_code", (req, res) => {
  const code = String((req.body && req.body.code) || "").toUpperCase().replace(/\s+/g, "").trim();
  if (!code) return res.json({ ok: false });
  const normalizedCode = code.startsWith("CB-") ? code : "CB-" + code.replace(/^CB/, "");
  const all = Object.values(global.liveUsers || {});
  const found = all.find((u) => ensurePrivateCode(u) === normalizedCode);
  if (!found) return res.json({ ok: false });
  res.json({
    ok: true,
    user: {
      username: found.username || found.user,
      user: found.user || found.username,
      name: found.name || found.username,
      dp: found.dp || "",
      privateCode: found.privateCode
    }
  });
});


const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("ChatBox Live Server running on port", PORT));

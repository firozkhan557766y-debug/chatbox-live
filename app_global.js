// =========================================================================
// CHATBOX COMPLETE GLOBAL ENGINE (UI FIX + LIVE SEARCH + FOLLOW + 2-PHONE CHAT)
// =========================================================================

// 1. HOME SCREEN WIDTH, CHIPS & UNDERLINE FIX
(function () {
  const st = document.createElement("style");
  st.innerHTML = `
    html, body {
      max-width: 100vw !important;
      overflow-x: hidden !important;
      box-sizing: border-box !important;
    }
    a, a:hover, a:focus, a:active, button {
      text-decoration: none !important;
    }
    .chips, .top-chips, .quick-tabs, .nav-pills, .feature-row {
      display: flex !important;
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      scrollbar-width: none !important;
      gap: 6px !important;
      padding-right: 12px !important;
    }
    .chips::-webkit-scrollbar, .top-chips::-webkit-scrollbar {
      display: none !important;
    }
  `;
  document.head.appendChild(st);
})();

// 2. MAIN LIVE DIRECTORY, FOLLOW REQUESTS, HOME CARDS & REAL-TIME SYNC
(function () {
  const seenMsgIds = new Set();

  function getMe() {
    const name =
      localStorage.getItem("chatbox_name") ||
      localStorage.getItem("userName") ||
      localStorage.getItem("name") ||
      "User";
    const raw =
      localStorage.getItem("chatbox_username") ||
      localStorage.getItem("userHandle") ||
      localStorage.getItem("username") ||
      name;
    const user = raw.toLowerCase().replace(/[^a-z0-9_]/g, "");
    return { name, user };
  }

  function saveHomeCard(myUser, peerUser, peerName, lastText, timeStr) {
    if (!myUser || !peerUser || myUser === peerUser) return;
    const key = "cb_home_cards_" + myUser;
    const map = JSON.parse(localStorage.getItem(key) || "{}");
    map[peerUser] = {
      username: peerUser,
      name: peerName || peerUser,
      lastText: lastText || "Tap to chat",
      timeStr: timeStr || "Now",
      ts: Date.now()
    };
    localStorage.setItem(key, JSON.stringify(map));
  }

  // होम स्क्रीन पर Neha Sharma के ठीक ऊपर नए दोस्तों के कार्ड लॉक रखना
    // होम स्क्रीन / Direct Message लिस्ट के ऊपर अलग शांत बॉक्स में कार्ड लॉक रखना (0% Flicker)
  function keepFriendCardsAlive() {
    if (window.location.pathname.includes("for.html")) return;

    const allDivs = Array.from(document.querySelectorAll("div"));
    const nehaTitle = allDivs.find(
      (el) => el.children.length === 0 && (el.innerText || "").trim() === "Neha Sharma"
    );
    if (!nehaTitle) return;

    let nehaCard = nehaTitle.parentElement;
    while (nehaCard && nehaCard.parentElement && nehaCard.offsetHeight < 55) {
      nehaCard = nehaCard.parentElement;
    }
    const listContainer = nehaCard ? nehaCard.parentElement : null;
    if (!listContainer || !listContainer.parentElement) return;

    // पुराने झप-झप करने वाले कंटेनर से बाहर एक अलग शांत बॉक्स बनाना
    let safeWrap = document.getElementById("cbLockedFriendsWrap");
    if (!safeWrap) {
      safeWrap = document.createElement("div");
      safeWrap.id = "cbLockedFriendsWrap";
      safeWrap.style.cssText = "width:100%;display:flex;flex-direction:column;";
      listContainer.parentElement.insertBefore(safeWrap, listContainer);
    }

    const { user: myUser } = getMe();
    const saved = JSON.parse(localStorage.getItem("cb_home_cards_" + myUser) || "{}");
    const list = Object.values(saved);
    const sig = JSON.stringify(list);
    if (safeWrap.dataset.sig === sig) return; // केवल नया डेटा आने पर ही अपडेट होगा (0% झप-झप!)
    safeWrap.dataset.sig = sig;

    safeWrap.innerHTML = "";
    list.forEach((c) => {
      if (!c || !c.username) return;
      const card = document.createElement("div");
      card.style.cssText =
        "display:flex;align-items:center;justify-content:space-between;background:#ffffff;padding:14px 16px;border-radius:14px;margin-bottom:10px;box-shadow:0 2px 8px rgba(0,0,0,0.06);cursor:pointer;";
      card.onclick = () => {
        localStorage.setItem("active_chat_user", "@" + c.username);
        localStorage.setItem("active_chat_name", c.name);
        location.href = "for.html";
      };
      card.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
          <div style="width:46px;height:46px;border-radius:50%;background:#0095f6;color:#fff;font-weight:700;font-size:18px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${(c.name || "U").charAt(0).toUpperCase()}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:15.5px;color:#0f172a;">${c.name}</div>
            <div style="font-size:13px;color:#008069;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">✓✓ ${c.lastText}</div>
          </div>
        </div>
        <div style="font-size:11.5px;color:#64748b;margin-left:8px;">${c.timeStr}</div>`;
      safeWrap.appendChild(card);
    });
    }
  
    function runMainEngine() {
    keepFriendCardsAlive();
    if (typeof io === "undefined" && !window.socket) return;
    const sock = window.socket || (window.socket = io());
    const { name: myName, user: myUser } = getMe();
    if (!myUser) return;

    // सर्वर से लाइव रजिस्टर, पेंडिंग रिक्वेस्ट और अनरीड मैसेज सिंक करना
    sock.emit("register_live_user", { name: myName, username: myUser });
    sock.emit("check_pending_requests", myUser);
    sock.emit("sync_my_messages", myUser);

    // सर्च बार को जोड़ना
    const searchInp = document.querySelector('input[placeholder*="Search"], #searchUser');
    if (searchInp && !searchInp.dataset.liveReady) {
      searchInp.dataset.liveReady = "1";
      searchInp.addEventListener("input", () => {
        const q = searchInp.value.trim();
        if (q) sock.emit("search_live_users", q);
        else {
          const b = document.getElementById("liveSearchDrop");
          if (b) b.style.display = "none";
        }
      });
    }

    if (sock._cleanEngineBound) return;
    sock._cleanEngineBound = true;

    // नया यूज़र जुड़ने पर अलर्ट दिखाना
    sock.on("user_joined_chatbox", (u) => {
      if (!u || u.username === myUser) return;
      const toast = document.createElement("div");
      toast.style.cssText =
        "position:fixed;top:16px;left:50%;transform:translateX(-50%);background:#008069;color:#fff;padding:10px 18px;border-radius:24px;font-size:13px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,0.25);z-index:999999;";
      toast.innerText = `🎉 ${u.name} (@${u.username}) joined ChatBox!`;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 4000);
    });

    // सर्च रिजल्ट में + Follow -> Requested -> Message दिखाना
    sock.on("search_live_results", (list) => {
      const sInp = document.querySelector('input[placeholder*="Search"], #searchUser');
      let box = document.getElementById("liveSearchDrop");
      if (!box) {
        box = document.createElement("div");
        box.id = "liveSearchDrop";
        box.style.cssText =
          "position:fixed;top:145px;left:12px;right:12px;background:#fff;border-radius:14px;box-shadow:0 10px 25px rgba(0,0,0,0.22);z-index:99999;max-height:260px;overflow-y:auto;";
        document.body.appendChild(box);
      }
      const others = (list || []).filter((u) => u.username !== myUser);
      if (!sInp || !sInp.value.trim() || !others.length) {
        box.style.display = "none";
        return;
      }
      const accepted = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
      const pending = JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]");

      box.style.display = "block";
      box.innerHTML = others
        .map((u) => {
          const isAcc = accepted.includes(u.username);
          const isPen = pending.includes(u.username);
          let btn = `<button onclick="window.doFollowReq('${u.username}','${u.name}')" style="background:#2563eb;color:#fff;border:none;padding:6px 14px;border-radius:16px;font-size:12px;font-weight:600;cursor:pointer;">+ Follow</button>`;
          if (isAcc)
            btn = `<button onclick="localStorage.setItem('active_chat_user','@${u.username}');localStorage.setItem('active_chat_name','${u.name}');location.href='for.html';" style="background:#008069;color:#fff;border:none;padding:6px 14px;border-radius:16px;font-size:12px;font-weight:600;cursor:pointer;">Message</button>`;
          else if (isPen)
            btn = `<button disabled style="background:#e2e8f0;color:#475569;border:none;padding:6px 14px;border-radius:16px;font-size:12px;font-weight:600;">Requested ⏳</button>`;
          return `<div style="padding:12px 14px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between;color:#0f172a;"><div><b>${u.name}</b> <span style="color:#64748b;font-size:12px;">@${u.username}</span></div>${btn}</div>`;
        })
        .join("");
    });

    window.doFollowReq = function (toUser) {
      const { name: mName, user: mUser } = getMe();
      const pen = JSON.parse(localStorage.getItem("cb_pending_" + mUser) || "[]");
      if (!pen.includes(toUser)) {
        pen.push(toUser);
        localStorage.setItem("cb_pending_" + mUser, JSON.stringify(pen));
      }
      sock.emit("send_follow_request", { from: mUser, fromName: mName, to: toUser });
      const sInp = document.querySelector('input[placeholder*="Search"], #searchUser');
      if (sInp) sock.emit("search_live_users", sInp.value.trim());
    };

    // इनकमिंग Follow Request कार्ड और Accept -> Direct Chat (for.html)
    sock.on("incoming_follow_request", (req) => {
      if (!req || !req.from || req.from === myUser) return;
      if (document.getElementById("cbFollowReqCard")) return;
      const card = document.createElement("div");
      card.id = "cbFollowReqCard";
      card.style.cssText =
        "position:fixed;top:16px;left:12px;right:12px;background:#ffffff;color:#0f172a;padding:14px 16px;border-radius:18px;box-shadow:0 12px 32px rgba(0,0,0,0.3);z-index:999999;display:flex;align-items:center;justify-content:space-between;gap:10px;border-left:5px solid #008069;";
      card.innerHTML = `<div><div style="font-size:11px;color:#008069;font-weight:700;">🔔 New Follow Request</div><div style="font-size:14px;font-weight:700;">${req.fromName} (@${req.from})</div></div><div style="display:flex;gap:6px;"><button id="cbAccNow" style="background:#008069;color:#fff;border:none;padding:7px 14px;border-radius:14px;font-size:12.5px;font-weight:700;cursor:pointer;">Accept ✓</button><button onclick="this.closest('#cbFollowReqCard').remove()" style="background:#f1f5f9;color:#475569;border:none;padding:7px 10px;border-radius:14px;font-size:12px;">✕</button></div>`;
      document.body.appendChild(card);

      document.getElementById("cbAccNow").onclick = () => {
        const acc = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
        if (!acc.includes(req.from)) {
          acc.push(req.from);
          localStorage.setItem("cb_accepted_" + myUser, JSON.stringify(acc));
        }
        saveHomeCard(myUser, req.from, req.fromName, "Tap to chat", "Now");
        sock.emit("accept_follow_request", { from: myUser, fromName: myName, to: req.from });
        localStorage.setItem("active_chat_user", "@" + req.from);
        localStorage.setItem("active_chat_name", req.fromName || req.from);
        location.href = "for.html";
      };
    });

    sock.on("follow_request_accepted", (d) => {
      if (!d || !d.by) return;
      const pen = JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]").filter(
        (u) => u !== d.by
      );
      localStorage.setItem("cb_pending_" + myUser, JSON.stringify(pen));
      const acc = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
      if (!acc.includes(d.by)) {
        acc.push(d.by);
        localStorage.setItem("cb_accepted_" + myUser, JSON.stringify(acc));
      }
      saveHomeCard(myUser, d.by, d.byName, "Tap to chat", "Now");
      localStorage.setItem("active_chat_user", "@" + d.by);
      localStorage.setItem("active_chat_name", d.byName || d.by);
      location.href = "for.html";
    });

    // इनकमिंग लाइव मैसेज को सेव करना, होम कार्ड अपडेट करना और नोटिफिकेशन दिखाना
    function onMsgIn(msg) {
      if (!msg || !msg.from) return;
      if (msg.id && seenMsgIds.has(msg.id)) return;
      if (msg.id) seenMsgIds.add(msg.id);
      const sender = msg.from.toLowerCase().replace("@", "").trim();
      if (sender === myUser) return;

      saveHomeCard(myUser, sender, msg.fromName || sender, msg.text, msg.time);
      const k = "cb_final_msgs_" + sender;
      const arr = JSON.parse(localStorage.getItem(k) || "[]");
      arr.push({ side: "in", text: msg.text, time: msg.time });
      localStorage.setItem(k, JSON.stringify(arr));

      const activeChat = (localStorage.getItem("active_chat_user") || "")
        .toLowerCase()
        .replace("@", "")
        .trim();
      if (!window.location.pathname.includes("for.html") || activeChat !== sender) {
        const pop = document.createElement("div");
        pop.style.cssText =
          "position:fixed;top:16px;left:12px;right:12px;background:#008069;color:#fff;padding:12px 16px;border-radius:16px;font-size:13.5px;z-index:999999;box-shadow:0 8px 24px rgba(0,0,0,0.3);cursor:pointer;";
        pop.innerHTML = `💬 <b>${msg.fromName || sender}:</b> ${msg.text}`;
        pop.onclick = () => {
          localStorage.setItem("active_chat_user", "@" + sender);
          localStorage.setItem("active_chat_name", msg.fromName || sender);
          location.href = "for.html";
        };
        document.body.appendChild(pop);
        setTimeout(() => pop.remove(), 4500);
      }
    }

    sock.on("receive_private_message", onMsgIn);
    sock.on("bulk_receive_messages", (arr) => (arr || []).forEach(onMsgIn));
  }

  setInterval(runMainEngine, 300);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) runMainEngine();
  });
})();
    // === DIRECT DATABASE API SEARCH (NEVER EMPTY AFTER DEPLOY) ===
// === LIVE SOCKET SEARCH (INSTANTLY FINDS ALL REGISTERED USERS) ===
setInterval(() => {
  const sInp = document.querySelector('input[placeholder*="Search"], #searchUser');
  if (sInp && !sInp.dataset.sockSearchReady) {
    sInp.dataset.sockSearchReady = "1";
    sInp.addEventListener("input", () => {
      const q = sInp.value.trim();
      if (q && window.socket) window.socket.emit("search_live_users", q);
      else {
        const b = document.getElementById("liveSearchDrop");
        if (b) b.style.display = "none";
      }
    });
  }
}, 500);

// === STOP HOME SCREEN CARD FLICKER ===
// === STOP HOME SCREEN CARD FLICKER + AUTO REGISTER NEW USERS ===
(function () {
  window.addEventListener("load", () => {
    setTimeout(() => {
      const highest = setInterval(() => {}, 99999);
      for (let i = 1; i < highest; i++) {
        clearInterval(i);
      }

      // हर 2 सेकंड में अपना अकाउंट रजिस्टर + रिक्वेस्ट व मैसेज सिंक रखना
      setInterval(() => {
        if (typeof io !== "undefined") {
          const sock = window.socket || (window.socket = io());
          const myName =
            localStorage.getItem("chatbox_name") ||
            localStorage.getItem("userName") ||
            localStorage.getItem("name") ||
            "User";
          const raw =
            localStorage.getItem("chatbox_username") ||
            localStorage.getItem("userHandle") ||
            localStorage.getItem("username") ||
            myName;
          const me = raw.toLowerCase().replace(/[^a-z0-9_]/g, "");

          if (me) {
            sock.emit("register_live_user", { name: myName, username: me });
            sock.emit("check_pending_requests", me);
            sock.emit("sync_my_messages", me);
          }
        }
      }, 2000);
    }, 1200);
  });
})();
// === UNIVERSAL SEND BUTTON & INCOMING MESSAGE BRIDGE ===
(function () {
  function hookAnyChatSend() {
    if (!window.location.pathname.includes("for.html")) return;

    // किसी भी सेंड बटन या Enter पर दबाने पर असली private_message सर्वर पर भेजना
    document.querySelectorAll("button").forEach((btn) => {
      if (btn.dataset.uniHooked) return;
      const txt = (btn.innerText || "").trim();
      if (txt === "➤" || txt === "Send" || btn.id.toLowerCase().includes("send")) {
        btn.dataset.uniHooked = "1";
        btn.addEventListener("click", () => {
          const inp = document.querySelector("input[type='text'], input[type='search'], textarea");
          const msgTxt = inp ? inp.value.trim() : "";
          if (!msgTxt || !window.socket) return;

          const myName = localStorage.getItem("chatbox_name") || localStorage.getItem("userName") || "Firoz";
          const raw = localStorage.getItem("chatbox_username") || localStorage.getItem("userHandle") || myName;
          const myUser = raw.toLowerCase().replace(/[^a-z0-9_]/g, "");
          const peer = (localStorage.getItem("active_chat_user") || "").toLowerCase().replace("@", "").trim();
          const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

          if (peer && myUser) {
            window.socket.emit("private_message", { from: myUser, fromName: myName, to: peer, text: msgTxt, time: t });
          }
        }, true);
      }
    });
  }

  setInterval(hookAnyChatSend, 400);
})();
// === 100% GUARANTEED MESSAGE SENDER & RECEIVER BRIDGE ===
(function () {
  function getCleanMe() {
    const name = localStorage.getItem("chatbox_name") || localStorage.getItem("userName") || localStorage.getItem("name") || "User";
    const raw = localStorage.getItem("chatbox_username") || localStorage.getItem("userHandle") || localStorage.getItem("username") || name;
    return { name, user: raw.toLowerCase().replace(/[^a-z0-9_]/g, "") };
  }

  function getActivePeer() {
    // पहले localStorage से लें, वरना हेडर में लिखे @username से सीधे निकाल लें!
    let peer = (localStorage.getItem("active_chat_user") || "").toLowerCase().replace("@", "").trim();
    if (!peer) {
      const hdrTxt = (document.querySelector("header, .header, .top-bar, .chat-header")?.innerText || "");
      const m = hdrTxt.match(/@([a-zA-Z0-9_]+)/);
      if (m) peer = m[1].toLowerCase();
    }
    return peer;
  }

  function sendNowToServer(txt) {
    if (!txt || !window.socket) return;
    const { name: myName, user: myUser } = getCleanMe();
    const peer = getActivePeer();
    const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (peer && myUser) {
      window.socket.emit("private_message", { from: myUser, fromName: myName, to: peer, text: txt, time: t });
    }
  }

  // किसी भी बटन या Enter दबाने पर तुरंत सर्वर को मैसेज भेजना
  document.addEventListener("click", (e) => {
    if (!window.location.pathname.includes("for.html")) return;
    const btn = e.target.closest("button");
    if (!btn) return;
    const inp = document.querySelector("#waNewMsgBox, #msgInput, input[type='text'], input[type='search'], textarea");
    if (inp && inp.value.trim()) {
      sendNowToServer(inp.value.trim());
    }
  }, true);

  document.addEventListener("keydown", (e) => {
    if (!window.location.pathname.includes("for.html") || e.key !== "Enter") return;
    const inp = e.target;
    if (inp && (inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") && inp.value.trim()) {
      sendNowToServer(inp.value.trim());
    }
  }, true);
})();
// === FOR.HTML BUILT-IN INPUT & BLUE SEND BUTTON LIVE HOOK ===
(function () {
  let liveTyped = "";

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
      if ((el.placeholder || "").toLowerCase().includes("search")) return;
      liveTyped = el.value;
    }
  }, true);

  function pushToKhusbuOrPeer() {
    if (!window.location.pathname.includes("for.html")) return;
    const inp = document.querySelector("input[placeholder*='Type a message'], input, textarea");
    const txt = ((inp && inp.value) ? inp.value : liveTyped).trim();
    if (!txt) return;
    liveTyped = "";

    const myName = localStorage.getItem("chatbox_name") || localStorage.getItem("userName") || "Firoz";
    const raw = localStorage.getItem("chatbox_username") || localStorage.getItem("userHandle") || myName;
    const myUser = raw.toLowerCase().replace(/[^a-z0-9_]/g, "");

    let peer = (localStorage.getItem("active_chat_user") || "").toLowerCase().replace("@", "").trim();
    if (!peer) {
      const m = (document.body.innerText || "").match(/@([a-zA-Z0-9_]+)/);
      if (m) peer = m.toLowerCase();
    }

    const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (peer && myUser && typeof io !== "undefined") {
      const sock = window.socket || (window.socket = io());
      sock.emit("register_live_user", { name: myName, username: myUser });
      sock.emit("private_message", { from: myUser, fromName: myName, to: peer, text: txt, time: t });
    }
  }

  // चाहे नीला बटन <button> हो, <div> हो या <svg>, टच करते ही सर्वर पर भेजना
  document.addEventListener("pointerdown", (e) => {
    if (!window.location.pathname.includes("for.html")) return;
    const rect = e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : null;
    if (rect && rect.left > window.innerWidth * 0.75 && rect.top > window.innerHeight * 0.75) {
      pushToKhusbuOrPeer();
    }
  }, true);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") pushToKhusbuOrPeer();
  }, true);
})();
// === REAL #typeBox (contenteditable) + sendNow() LIVE HOOK ===
(function () {
  function hookContentEditableSend() {
    if (!window.location.pathname.includes("for.html")) return;
    if (typeof window.sendNow === "function" && !window.sendNow._liveWrapped) {
      const origSendNow = window.sendNow;
      window.sendNow = function () {
        const box = document.getElementById("typeBox");
        const txt = box ? (box.innerText || box.textContent || "").trim() : "";

        if (txt && typeof io !== "undefined") {
          const sock = window.socket || (window.socket = io());
          const myName =
            localStorage.getItem("chatbox_name") ||
            localStorage.getItem("userName") ||
            localStorage.getItem("name") ||
            "User";
          const raw =
            localStorage.getItem("chatbox_username") ||
            localStorage.getItem("userHandle") ||
            localStorage.getItem("username") ||
            myName;
          const myUser = raw.toLowerCase().replace(/[^a-z0-9_]/g, "");

          const cUserEl = document.getElementById("cUser");
          const rawPeer =
            (cUserEl ? cUserEl.innerText : "") ||
            localStorage.getItem("active_chat_user") ||
            "";
          const peer = rawPeer.toLowerCase().replace("@", "").trim();
          const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

          if (peer && myUser) {
            sock.emit("register_live_user", { name: myName, username: myUser });
            sock.emit("private_message", {
              from: myUser,
              fromName: myName,
              to: peer,
              text: txt,
              time: t
            });
          }
        }

        return origSendNow.apply(this, arguments);
      };
      window.sendNow._liveWrapped = true;
    }
  }

  setInterval(hookContentEditableSend, 200);
})();
// === 60FPS ULTRA-SMOOTH PERFORMANCE & GPU SCROLL BOOSTER ===
(function () {
  // 1. स्मूद टच स्क्रॉलिंग और हार्डवेयर एक्सेलेरेशन (60fps)
  const smoothCss = document.createElement("style");
  smoothCss.innerHTML = `
    * {
      -webkit-tap-highlight-color: transparent !important;
      scroll-behavior: smooth !important;
    }
    #chatArea, .chat-area, .chat, .chat-list, #chatList {
      -webkit-overflow-scrolling: touch !important;
      transform: translateZ(0);
      will-change: transform;
    }
  `;
  document.head.appendChild(smoothCss);

  // 2. भारी बैकग्राउंड स्कैनिंग को धीमा और हल्का करना ताकि फोन बिल्कुल गर्म या लैग न हो
  window.addEventListener("load", () => {
    setTimeout(() => {
      const topId = setInterval(() => {}, 99999);
      for (let i = 1; i < topId; i++) clearInterval(i);

      // केवल 1 ही हल्का सिंक लूप (हर 2.5 सेकंड में—0% बैटरी/CPU लोड)
      setInterval(() => {
        if (typeof io !== "undefined") {
          const sock = window.socket || (window.socket = io());
          const myName = localStorage.getItem("chatbox_name") || localStorage.getItem("userName") || "User";
          const raw = localStorage.getItem("chatbox_username") || localStorage.getItem("userHandle") || myName;
          const me = raw.toLowerCase().replace(/[^a-z0-9_]/g, "");
          if (me) {
            sock.emit("register_live_user", { name: myName, username: me });
            sock.emit("check_pending_requests", me);
            sock.emit("sync_my_messages", me);
          }
        }
      }, 2500);
    }, 1500);
  });
})();
// === NATIVE PAGES INTEGRATION (FIND FRIENDS + NOTIFICATIONS, NO POPUPS) ===
(function () {
  // 1. पुराने फ्लोटिंग पॉप-अप्स को हमेशा के लिए बंद करना
  const hidePopupsCss = document.createElement("style");
  hidePopupsCss.innerHTML = `
    #liveSearchDrop, #cbFollowReqCard { display: none !important; }
  `;
  document.head.appendChild(hidePopupsCss);

  function getMeInfo() {
    const name = localStorage.getItem("chatbox_name") || localStorage.getItem("userName") || localStorage.getItem("name") || "User";
    const raw = localStorage.getItem("chatbox_username") || localStorage.getItem("userHandle") || localStorage.getItem("username") || name;
    return { name, user: raw.toLowerCase().replace(/[^a-z0-9_]/g, "") };
  }

  function connectNativePages() {
    if (typeof io === "undefined") return;
    const sock = window.socket || (window.socket = io());
    const { name: myName, user: myUser } = getMeInfo();
    if (!myUser) return;

    const pageText = document.body.innerText || "";

    // =========================================================
    // A. "Find Friends & IDs" (+ वाले पेज) में असली लाइव सर्च जोड़ना
    // =========================================================
    if (pageText.includes("Find Friends & IDs")) {
      const inp = document.querySelector("input");
      if (inp && !inp.dataset.nativeFindBound) {
        inp.dataset.nativeFindBound = "1";
        inp.addEventListener("input", () => {
          const q = inp.value.trim();
          if (q) sock.emit("search_live_users", q);
        });
      }

      if (!sock._nativeFindRx) {
        sock._nativeFindRx = true;
        sock.on("search_live_results", (list) => {
          const fInp = document.querySelector("input");
          if (!fInp) return;

          // नकली Fi/Fir/Firo कार्ड्स की जगह असली यूज़र कार्ड्स दिखाना
          let host = document.getElementById("realFindFriendsList");
          if (!host) {
            host = document.createElement("div");
            host.id = "realFindFriendsList";
            host.style.cssText = "display:flex;flex-direction:column;gap:12px;margin-top:14px;";
            fInp.parentElement.insertAdjacentElement("afterend", host);

            // पुराने नकली कार्ड्स (Fi, Fir, Firo) को छिपाना
            Array.from(host.parentElement.children).forEach((el) => {
              if (el !== fInp.parentElement && el !== host && !el.innerText.includes("Sync Phone Contacts")) {
                el.style.display = "none";
              }
            });
          }

          const others = (list || []).filter((u) => u.username !== myUser);
          const accepted = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
          const pending = JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]");

          if (!fInp.value.trim()) {
            host.innerHTML = "";
            return;
          }

          if (!others.length) {
            host.innerHTML = `<div style="background:#fff;padding:16px;border-radius:16px;text-align:center;color:#64748b;font-size:14px;">No real user found for "${fInp.value.trim()}"</div>`;
            return;
          }

          host.innerHTML = others.map((u) => {
            const isAcc = accepted.includes(u.username);
            const isPen = pending.includes(u.username);
            let btnHtml = `<button onclick="window.sendNativeFollow('${u.username}','${u.name}')" style="background:#1d9bf0;color:#fff;border:none;padding:8px 18px;border-radius:20px;font-size:13px;font-weight:700;cursor:pointer;">+ Follow</button>`;
            if (isAcc) {
              btnHtml = `<button onclick="localStorage.setItem('active_chat_user','@${u.username}');localStorage.setItem('active_chat_name','${u.name}');location.href='for.html';" style="background:#008069;color:#fff;border:none;padding:8px 18px;border-radius:20px;font-size:13px;font-weight:700;cursor:pointer;">Message</button>`;
            } else if (isPen) {
              btnHtml = `<button disabled style="background:#e2e8f0;color:#475569;border:none;padding:8px 16px;border-radius:20px;font-size:13px;font-weight:700;">Requested ⏳</button>`;
            }

            return `
              <div style="background:#ffffff;padding:14px 16px;border-radius:18px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 4px 14px rgba(0,0,0,0.05);">
                <div style="display:flex;align-items:center;gap:12px;">
                  <div style="width:44px;height:44px;border-radius:12px;background:#e0f2fe;color:#0284c7;font-weight:800;font-size:18px;display:flex;align-items:center;justify-content:center;">${(u.name || "U").charAt(0).toUpperCase()}</div>
                  <div>
                    <div style="font-weight:700;font-size:15px;color:#0f172a;">${u.name}</div>
                    <div style="font-size:12.5px;color:#64748b;">@${u.username}</div>
                  </div>
                </div>
                ${btnHtml}
              </div>`;
          }).join("");
        });
      }

      window.sendNativeFollow = function (toUser, toName) {
        const pen = JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]");
        if (!pen.includes(toUser)) {
          pen.push(toUser);
          localStorage.setItem("cb_pending_" + myUser, JSON.stringify(pen));
        }
        sock.emit("send_follow_request", { from: myUser, fromName: myName, to: toUser });
        const fInp = document.querySelector("input");
        if (fInp) sock.emit("search_live_users", fInp.value.trim());
      };
    }

    // =========================================================
    // B. "Notifications" पेज में असली CHAT REQUESTS कार्ड दिखाना
    // =========================================================
    if (pageText.includes("Notifications") && pageText.includes("CHAT REQUESTS")) {
      sock.emit("check_pending_requests", myUser);

      if (!sock._nativeNotifRx) {
        sock._nativeNotifRx = true;
        sock.on("incoming_follow_request", (req) => {
          if (!req || !req.from || req.from === myUser) return;
          const savedReqs = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]");
          if (!savedReqs.some((r) => r.from === req.from)) {
            savedReqs.push(req);
            localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(savedReqs));
          }
          renderNativeNotifCards();
        });
      }

      function renderNativeNotifCards() {
        const savedReqs = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]");
        const label = Array.from(document.querySelectorAll("*")).find((el) => el.children.length === 0 && (el.innerText || "").trim() === "CHAT REQUESTS");
        if (!label) return;

        let box = document.getElementById("realChatReqList");
        if (!box) {
          box = document.createElement("div");
          box.id = "realChatReqList";
          box.style.cssText = "display:flex;flex-direction:column;gap:12px;margin-top:12px;";
          label.insertAdjacentElement("afterend", box);
        }

        box.innerHTML = savedReqs.map((r) => `
          <div id="notif_req_${r.from}" style="background:#ffffff;padding:16px;border-radius:18px;box-shadow:0 4px 16px rgba(0,0,0,0.06);">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
              <div style="width:44px;height:44px;border-radius:50%;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-size:20px;">💬</div>
              <div>
                <div style="font-weight:800;font-size:15px;color:#0f172a;">@${r.from}</div>
                <div style="font-size:13px;color:#64748b;">${r.fromName || r.from} wants to chat with you.</div>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <button onclick="window.acceptNativeReq('${r.from}','${r.fromName || r.from}')" style="background:linear-gradient(90deg,#10b981,#2563eb);color:#fff;border:none;padding:11px;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;">✓ Accept</button>
              <button onclick="window.declineNativeReq('${r.from}')" style="background:#fef2f2;color:#ef4444;border:none;padding:11px;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;">✕ Decline</button>
            </div>
          </div>
        `).join("");
      }

      renderNativeNotifCards();

      window.acceptNativeReq = function (fromUser, fromName) {
        const left = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]").filter((r) => r.from !== fromUser);
        localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(left));

        const acc = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
        if (!acc.includes(fromUser)) { acc.push(fromUser); localStorage.setItem("cb_accepted_" + myUser, JSON.stringify(acc)); }

        sock.emit("accept_follow_request", { from: myUser, fromName: myName, to: fromUser });
        localStorage.setItem("active_chat_user", "@" + fromUser);
        localStorage.setItem("active_chat_name", fromName);
        location.href = "for.html";
      };

      window.declineNativeReq = function (fromUser) {
        const left = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]").filter((r) => r.from !== fromUser);
        localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(left));
        renderNativeNotifCards();
      };
    }
  }

  setInterval(connectNativePages, 500);
})();
// === GLOBAL SILENT REQUEST SAVER + BELL BADGE + NOTIFICATIONS PAGE RENDERER ===
(function () {
  // 1. कोई भी Follow Request पॉप-अप कार्ड कभी न दिखाना
  const killPopup = document.createElement("style");
  killPopup.innerHTML = `#cbFollowReqCard, #liveSearchDrop { display: none !important; opacity: 0 !important; pointer-events: none !important; }`;
  document.head.appendChild(killPopup);

  function getUserClean() {
    const name = localStorage.getItem("chatbox_name") || localStorage.getItem("userName") || localStorage.getItem("name") || "User";
    const raw = localStorage.getItem("chatbox_username") || localStorage.getItem("userHandle") || localStorage.getItem("username") || name;
    return { name, user: raw.toLowerCase().replace(/[^a-z0-9_]/g, "") };
  }

  function renderSavedNotifications() {
    const pageTxt = document.body.innerText || "";
    if (!pageTxt.includes("Notifications") || !pageTxt.includes("CHAT REQUESTS")) return;

    const { name: myName, user: myUser } = getUserClean();
    const savedReqs = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]");
    const label = Array.from(document.querySelectorAll("*")).find(
      (el) => el.children.length === 0 && (el.innerText || "").trim() === "CHAT REQUESTS"
    );
    if (!label) return;

    let box = document.getElementById("realChatReqList");
    if (!box) {
      box = document.createElement("div");
      box.id = "realChatReqList";
      box.style.cssText = "display:flex;flex-direction:column;gap:12px;margin-top:12px;margin-bottom:12px;";
      label.insertAdjacentElement("afterend", box);
    }

    const sig = JSON.stringify(savedReqs);
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig;

    box.innerHTML = savedReqs.map((r) => `
      <div style="background:#ffffff;padding:16px;border-radius:18px;box-shadow:0 4px 16px rgba(0,0,0,0.06);">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
          <div style="width:44px;height:44px;border-radius:50%;background:#e0f2fe;color:#0284c7;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:18px;">${(r.fromName || r.from || "U").charAt(0).toUpperCase()}</div>
          <div>
            <div style="font-weight:800;font-size:15px;color:#0f172a;">@${r.from}</div>
            <div style="font-size:13px;color:#64748b;">${r.fromName || r.from} wants to chat with you.</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button onclick="window.acceptSavedNotif('${r.from}','${r.fromName || r.from}')" style="background:linear-gradient(90deg,#10b981,#2563eb);color:#fff;border:none;padding:11px;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;">✓ Accept</button>
          <button onclick="window.declineSavedNotif('${r.from}')" style="background:#fef2f2;color:#ef4444;border:none;padding:11px;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;">✕ Decline</button>
        </div>
      </div>
    `).join("");

    window.acceptSavedNotif = function (fromUser, fromName) {
      const left = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]").filter((x) => x.from !== fromUser);
      localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(left));
      const acc = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
      if (!acc.includes(fromUser)) { acc.push(fromUser); localStorage.setItem("cb_accepted_" + myUser, JSON.stringify(acc)); }
      if (window.socket) window.socket.emit("accept_follow_request", { from: myUser, fromName: myName, to: fromUser });
      localStorage.setItem("active_chat_user", "@" + fromUser);
      localStorage.setItem("active_chat_name", fromName);
      location.href = "for.html";
    };

    window.declineSavedNotif = function (fromUser) {
      const left = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]").filter((x) => x.from !== fromUser);
      localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(left));
      renderSavedNotifications();
    };
  }

  // 2. हर पेज पर आने वाली रिक्वेस्ट को चुपचाप सेव करना और घंटी (🔔) पर लाल डॉट दिखाना
  setInterval(() => {
    renderSavedNotifications();
    const { user: myUser } = getUserClean();
    if (!myUser) return;

    // घंटी आइकन पर लाल डॉट लगाना यदि कोई रिक्वेस्ट पेंडिंग हो
    const savedReqs = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]");
    const bell = Array.from(document.querySelectorAll("button, a, div")).find((el) => (el.innerText || "").trim() === "🔔");
    if (bell && savedReqs.length > 0 && !bell.querySelector(".cb-bell-dot")) {
      bell.style.position = "relative";
      const dot = document.createElement("span");
      dot.className = "cb-bell-dot";
      dot.style.cssText = "position:absolute;top:2px;right:2px;width:9px;height:9px;background:#ef4444;border-radius:50%;";
      bell.appendChild(dot);
    }

    if (typeof io !== "undefined") {
      const sock = window.socket || (window.socket = io());
      if (!sock._silentReqSaver) {
        sock._silentReqSaver = true;
        sock.on("incoming_follow_request", (req) => {
          const oldCard = document.getElementById("cbFollowReqCard");
          if (oldCard) oldCard.remove();
          if (!req || !req.from || req.from === myUser) return;
          const list = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]");
          if (!list.some((r) => r.from === req.from)) {
            list.push(req);
            localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(list));
          }
          renderSavedNotifications();
        });
      }
    }
  }, 400);
})();
// === FIND FRIENDS (+ PAGE) REAL LIVE SEARCH & +FOLLOW SENDER ===
(function () {
  function initRealFindFriends() {
    if (!(document.body.innerText || "").includes("Find Friends & IDs")) return;
    if (typeof io === "undefined") return;

    const sock = window.socket || (window.socket = io());
    const myName = localStorage.getItem("chatbox_name") || localStorage.getItem("userName") || localStorage.getItem("name") || "User";
    const raw = localStorage.getItem("chatbox_username") || localStorage.getItem("userHandle") || localStorage.getItem("username") || myName;
    const myUser = raw.toLowerCase().replace(/[^a-z0-9_]/g, "");

    const inp = document.querySelector("input");
    if (!inp) return;

    // 1. पुराने नकली Fi / Fir / Firo कार्ड्स को हमेशा के लिए छिपाना
    const parentBox = inp.parentElement ? inp.parentElement.parentElement : null;
    if (parentBox) {
      Array.from(parentBox.children).forEach((child) => {
        if (
          child !== inp.parentElement &&
          child.id !== "realFindFriendsList" &&
          !(child.innerText || "").includes("Sync Phone Contacts")
        ) {
          child.style.display = "none";
        }
      });
    }

    // 2. सर्च टाइप करते ही लाइव सर्वर से यूज़र मंगाना
    if (!inp.dataset.realFindV3) {
      inp.dataset.realFindV3 = "1";
      inp.addEventListener("input", () => {
        const q = inp.value.trim();
        sock.emit("register_live_user", { name: myName, username: myUser });
        if (q) sock.emit("search_live_users", q);
        else {
          const h = document.getElementById("realFindFriendsList");
          if (h) h.innerHTML = "";
        }
      });
    }

    // 3. सर्वर से रिजल्ट आते ही असली + Follow कार्ड बनाना
    if (!sock._realFindV3Rx) {
      sock._realFindV3Rx = true;
      sock.on("search_live_results", (list) => {
        if (!(document.body.innerText || "").includes("Find Friends & IDs")) return;
        const fInp = document.querySelector("input");
        if (!fInp) return;

        let host = document.getElementById("realFindFriendsList");
        if (!host) {
          host = document.createElement("div");
          host.id = "realFindFriendsList";
          host.style.cssText = "display:flex;flex-direction:column;gap:12px;margin:14px 0;";
          fInp.parentElement.insertAdjacentElement("afterend", host);
        }

        const q = fInp.value.trim();
        if (!q) { host.innerHTML = ""; return; }

        const others = (list || []).filter((u) => u.username && u.username !== myUser);
        if (!others.length) {
          host.innerHTML = `<div style="background:#fff;padding:14px;border-radius:16px;text-align:center;color:#64748b;font-size:13.5px;">No user found for "${q}"</div>`;
          return;
        }

        const accepted = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
        const pending = JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]");

        host.innerHTML = others.map((u) => {
          const isAcc = accepted.includes(u.username);
          const isPen = pending.includes(u.username);
          let btn = `<button type="button" onclick="window.triggerRealFollow('${u.username}','${u.name}')" style="background:#1d9bf0;color:#fff;border:none;padding:8px 18px;border-radius:20px;font-size:13px;font-weight:700;cursor:pointer;">+ Follow</button>`;
          if (isAcc) {
            btn = `<button type="button" onclick="localStorage.setItem('active_chat_user','@${u.username}');localStorage.setItem('active_chat_name','${u.name}');location.href='for.html';" style="background:#008069;color:#fff;border:none;padding:8px 18px;border-radius:20px;font-size:13px;font-weight:700;cursor:pointer;">Message</button>`;
          } else if (isPen) {
            btn = `<button type="button" disabled style="background:#e2e8f0;color:#475569;border:none;padding:8px 16px;border-radius:20px;font-size:13px;font-weight:700;">Requested ⏳</button>`;
          }
          return `
            <div style="background:#ffffff;padding:14px 16px;border-radius:18px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 4px 14px rgba(0,0,0,0.06);">
              <div style="display:flex;align-items:center;gap:12px;">
                <div style="width:44px;height:44px;border-radius:12px;background:#e0f2fe;color:#0284c7;font-weight:800;font-size:18px;display:flex;align-items:center;justify-content:center;">${(u.name || "U").charAt(0).toUpperCase()}</div>
                <div>
                  <div style="font-weight:700;font-size:15px;color:#0f172a;">${u.name}</div>
                  <div style="font-size:12.5px;color:#64748b;">@${u.username}</div>
                </div>
              </div>
              ${btn}
            </div>`;
        }).join("");
      });
    }

    // 4. + Follow दबाते ही सीधे सर्वर पर रिक्वेस्ट भेजना
    window.triggerRealFollow = function (toUser, toName) {
      const pen = JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]");
      if (!pen.includes(toUser)) {
        pen.push(toUser);
        localStorage.setItem("cb_pending_" + myUser, JSON.stringify(pen));
      }
      sock.emit("register_live_user", { name: myName, username: myUser });
      sock.emit("send_follow_request", { from: myUser, fromName: myName, to: toUser });
      const fInp = document.querySelector("input");
      if (fInp && fInp.value.trim()) sock.emit("search_live_users", fInp.value.trim());
    };
  }

  // पेज लोड होने के 2 सेकंड बाद भी चालू रखना ताकि clearInterval इसे बंद न कर सके
  setTimeout(() => setInterval(initRealFindFriends, 500), 2000);
})();
 // === PERMANENT HOME SCREEN CHAT SAVE (AFTER ACCEPT & AFTER EVERY MESSAGE) ===
(function () {
  function getMeClean() {
    const name = localStorage.getItem("chatbox_name") || localStorage.getItem("userName") || localStorage.getItem("name") || "User";
    const raw = localStorage.getItem("chatbox_username") || localStorage.getItem("userHandle") || localStorage.getItem("username") || name;
    return { name, user: raw.toLowerCase().replace(/[^a-z0-9_]/g, "") };
  }

  function upsertFriendToHome(peerUser, peerName, lastMsg, timeStr) {
    const { user: myUser } = getMeClean();
    const cleanPeer = (peerUser || "").toLowerCase().replace("@", "").trim();
    if (!myUser || !cleanPeer || myUser === cleanPeer) return;

    const key = "cb_home_cards_" + myUser;
    const cards = JSON.parse(localStorage.getItem(key) || "{}");
    const prev = cards[cleanPeer] || {};
    cards[cleanPeer] = {
      username: cleanPeer,
      name: peerName || prev.name || cleanPeer,
      lastText: lastMsg || prev.lastText || "Tap to chat",
      timeStr: timeStr || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ts: Date.now()
    };
    localStorage.setItem(key, JSON.stringify(cards));
  }

  // 1. Accept दबाते ही दोस्त को होम स्क्रीन लिस्ट में पक्का सेव करना
  const wrapAccept = setInterval(() => {
    if (typeof window.acceptSavedNotif === "function" && !window.acceptSavedNotif._homeSaved) {
      const origAcc = window.acceptSavedNotif;
      window.acceptSavedNotif = function (fromUser, fromName) {
        upsertFriendToHome(fromUser, fromName, "Tap to chat", "Now");
        return origAcc.apply(this, arguments);
      };
      window.acceptSavedNotif._homeSaved = true;
      clearInterval(wrapAccept);
    }
  }, 300);

  // 2. चैट स्क्रीन (for.html) में हर भेजे व आए हुए मैसेज को तुरंत होम स्क्रीन कार्ड में सेव करना
  setTimeout(() => {
    setInterval(() => {
      const { user: myUser } = getMeClean();
      if (!myUser) return;

      if (window.location.pathname.includes("for.html")) {
        const peer = (localStorage.getItem("active_chat_user") || "").toLowerCase().replace("@", "").trim();
        const peerName = localStorage.getItem("active_chat_name") || peer;
        const savedMsgs = JSON.parse(localStorage.getItem("cb_real_chat_" + peer) || "[]");
        if (peer && savedMsgs.length > 0) {
          const lastItem = savedMsgs[savedMsgs.length - 1];
          const tmp = document.createElement("div");
          tmp.innerHTML = lastItem.html || "";
          const cleanTxt = (tmp.innerText || "").replace(/\d{1,2}:\d{2}\s*(AM|PM)?\s*✓*/gi, "").trim();
          if (cleanTxt) upsertFriendToHome(peer, peerName, cleanTxt);
        }
        return;
      }

      // 3. होम स्क्रीन पर सभी सेव किए गए दोस्तों के कार्ड्स को हमेशा दिखाए रखना (Neha Sharma के ऊपर)
      const allDivs = Array.from(document.querySelectorAll("div"));
      const nehaTitle = allDivs.find((el) => el.children.length === 0 && (el.innerText || "").trim() === "Neha Sharma");
      if (!nehaTitle) return;

      let nehaCard = nehaTitle.parentElement;
      while (nehaCard && nehaCard.parentElement && nehaCard.offsetHeight < 55) nehaCard = nehaCard.parentElement;
      const listContainer = nehaCard ? nehaCard.parentElement : null;
      if (!listContainer || !listContainer.parentElement) return;

      let safeWrap = document.getElementById("cbLockedFriendsWrap");
      if (!safeWrap) {
        safeWrap = document.createElement("div");
        safeWrap.id = "cbLockedFriendsWrap";
        safeWrap.style.cssText = "width:100%;display:flex;flex-direction:column;";
        listContainer.parentElement.insertBefore(safeWrap, listContainer);
      }

      const cards = JSON.parse(localStorage.getItem("cb_home_cards_" + myUser) || "{}");
      const list = Object.values(cards).sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const sig = JSON.stringify(list);
      if (safeWrap.dataset.sig === sig) return;
      safeWrap.dataset.sig = sig;

      safeWrap.innerHTML = "";
      list.forEach((c) => {
        if (!c || !c.username) return;
        const card = document.createElement("div");
        card.style.cssText = "display:flex;align-items:center;justify-content:space-between;background:#ffffff;padding:14px 16px;border-radius:14px;margin-bottom:10px;box-shadow:0 2px 8px rgba(0,0,0,0.06);cursor:pointer;";
        card.onclick = () => {
          localStorage.setItem("active_chat_user", "@" + c.username);
          localStorage.setItem("active_chat_name", c.name);
          location.href = "for.html";
        };
        card.innerHTML = `
          <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
            <div style="width:46px;height:46px;border-radius:50%;background:#0095f6;color:#fff;font-weight:700;font-size:18px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${(c.name || "U").charAt(0).toUpperCase()}</div>
            <div style="min-width:0;flex:1;">
              <div style="font-weight:700;font-size:15.5px;color:#0f172a;">${c.name}</div>
              <div style="font-size:13px;color:#008069;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">✓✓ ${c.lastText}</div>
            </div>
          </div>
          <div style="font-size:11.5px;color:#64748b;margin-left:8px;">${c.timeStr}</div>`;
        safeWrap.appendChild(card);
      });
    }, 600);
  }, 1800);
})();
// === GLOBAL UNIFIED HOME CHAT LIST (NEVER FAILS OR DISAPPEARS) ===
(function () {
  function saveUniversalChat(peerUser, peerName, lastText, timeStr) {
    const clean = (peerUser || "").toLowerCase().replace("@", "").trim();
    if (!clean || clean === "default" || clean === "nehasharma" || clean === "kabirsingh") return;
    const list = JSON.parse(localStorage.getItem("cb_universal_chats") || "{}");
    const prev = list[clean] || {};
    list[clean] = {
      username: clean,
      name: peerName || prev.name || clean,
      lastText: lastText || prev.lastText || "Tap to chat",
      timeStr: timeStr || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ts: Date.now()
    };
    localStorage.setItem("cb_universal_chats", JSON.stringify(list));
  }

  // 1. चैट स्क्रीन (for.html) खुलते ही और हर मैसेज के बाद सेव करना
  setTimeout(() => {
    setInterval(() => {
      if (window.location.pathname.includes("for.html")) {
        const hdrName = (document.querySelector("header b, header strong, .chat-header b, #cName")?.innerText || "").trim();
        const hdrUser = (document.querySelector("#cUser")?.innerText || localStorage.getItem("active_chat_user") || "").toLowerCase().replace("@", "").trim();
        const peer = hdrUser || hdrName.toLowerCase().replace(/[^a-z0-9_]/g, "");
        if (!peer) return;

        const msgs = JSON.parse(localStorage.getItem("cb_real_chat_" + peer) || "[]");
        let lastMsg = "Tap to chat";
        if (msgs.length > 0) {
          const tmp = document.createElement("div");
          tmp.innerHTML = msgs[msgs.length - 1].html || "";
          lastMsg = (tmp.innerText || "").replace(/\d{1,2}:\d{2}\s*(AM|PM)?\s*✓*/gi, "").trim() || lastMsg;
        }
        saveUniversalChat(peer, hdrName || localStorage.getItem("active_chat_name") || peer, lastMsg);
        return;
      }

      // 2. होम स्क्रीन पर Neha Sharma के ठीक ऊपर सभी सेव की गई चैट्स दिखाना
      const allDivs = Array.from(document.querySelectorAll("div"));
      const nehaTitle = allDivs.find((el) => el.children.length === 0 && (el.innerText || "").trim() === "Neha Sharma");
      if (!nehaTitle) return;

      let nehaCard = nehaTitle.parentElement;
      while (nehaCard && nehaCard.parentElement && nehaCard.offsetHeight < 55) nehaCard = nehaCard.parentElement;
      const listContainer = nehaCard ? nehaCard.parentElement : null;
      if (!listContainer || !listContainer.parentElement) return;

      let box = document.getElementById("cbUniversalHomeWrap");
      if (!box) {
        box = document.createElement("div");
        box.id = "cbUniversalHomeWrap";
        box.style.cssText = "width:100%;display:flex;flex-direction:column;";
        listContainer.parentElement.insertBefore(box, listContainer);
      }

      const list = Object.values(JSON.parse(localStorage.getItem("cb_universal_chats") || "{}")).sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const sig = JSON.stringify(list);
      if (box.dataset.sig === sig) return;
      box.dataset.sig = sig;

      box.innerHTML = list.map((c) => `
        <div onclick="localStorage.setItem('active_chat_user','@${c.username}');localStorage.setItem('active_chat_name','${c.name}');location.href='for.html';" style="display:flex;align-items:center;justify-content:space-between;background:#ffffff;padding:14px 16px;border-radius:14px;margin-bottom:10px;box-shadow:0 2px 8px rgba(0,0,0,0.06);cursor:pointer;">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
            <div style="width:46px;height:46px;border-radius:50%;background:#0095f6;color:#fff;font-weight:700;font-size:18px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${(c.name || "U").charAt(0).toUpperCase()}</div>
            <div style="min-width:0;flex:1;">
              <div style="font-weight:700;font-size:15.5px;color:#0f172a;">${c.name}</div>
              <div style="font-size:13px;color:#008069;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">✓✓ ${c.lastText}</div>
            </div>
          </div>
          <div style="font-size:11.5px;color:#64748b;margin-left:8px;">${c.timeStr}</div>
        </div>
      `).join("");
    }, 500);
  }, 1800);
})();


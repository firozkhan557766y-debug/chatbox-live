// =========================================================================
// CHATBOX MASTER GLOBAL ENGINE v10 (ALL 43 SCREENS - WHATSAPP EXPERIENCE)
// =========================================================================

// 1. 60FPS SMOOTH UI, VIEWPORT WIDTH & ZERO-UNDERLINE FIX
(function () {
  const css = document.createElement("style");
  css.innerHTML = `
    html, body {
      max-width: 100vw !important;
      overflow-x: hidden !important;
      box-sizing: border-box !important;
      -webkit-tap-highlight-color: transparent !important;
    }
    a, a:hover, a:focus, a:active, button {
      text-decoration: none !important;
    }
    #cbFollowReqCard, #liveSearchDrop {
      display: none !important;
    }
    #chatArea, .chat-area, .chat, .chat-list, #chatList {
      -webkit-overflow-scrolling: touch !important;
      transform: translateZ(0);
    }
  `;
  document.head.appendChild(css);
})();

// 2. CORE LIVE SYNC, FIND FRIENDS, NOTIFICATIONS, HOME CHATS & CALL RINGING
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
    return { name, user: raw.toLowerCase().replace(/[^a-z0-9_]/g, "") };
  }

  function saveFriendCard(peerUser, peerName, lastMsg, timeStr) {
    const { user: myUser } = getMe();
    const clean = (peerUser || "").toLowerCase().replace("@", "").trim();
    if (!myUser || !clean || clean === myUser || clean === "default") return;

    const key = "cb_saved_chats_" + myUser;
    const map = JSON.parse(localStorage.getItem(key) || "{}");
    const prev = map[clean] || {};
    map[clean] = {
      username: clean,
      name: peerName || prev.name || clean,
      lastText: lastMsg || prev.lastText || "Tap to chat",
      timeStr: timeStr || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ts: Date.now()
    };
    localStorage.setItem(key, JSON.stringify(map));
  }

  // A. third.html (मुख्य चैट लिस्ट स्क्रीन) में बाहर सभी चैट्स सेव रखना
  function renderSavedChatsOnThirdHtml() {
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

    let safeWrap = document.getElementById("cbCleanThirdList");
    if (!safeWrap) {
      safeWrap = document.createElement("div");
      safeWrap.id = "cbCleanThirdList";
      safeWrap.style.cssText = "width:100%;display:flex;flex-direction:column;";
      listContainer.parentElement.insertBefore(safeWrap, listContainer);
    }

    const { user: myUser } = getMe();
    const savedMap = JSON.parse(localStorage.getItem("cb_saved_chats_" + myUser) || "{}");
    const list = Object.values(savedMap).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const sig = JSON.stringify(list);
    if (safeWrap.dataset.sig === sig) return;
    safeWrap.dataset.sig = sig;

    safeWrap.innerHTML = list
      .map(
        (c) => `
      <div onclick="localStorage.setItem('active_chat_user','@${c.username}');localStorage.setItem('active_chat_name','${c.name}');location.href='for.html';"
           style="display:flex;align-items:center;justify-content:space-between;background:#ffffff;padding:14px 16px;border-radius:14px;margin-bottom:10px;box-shadow:0 2px 8px rgba(0,0,0,0.06);cursor:pointer;">
        <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
          <div style="width:46px;height:46px;border-radius:50%;background:#008069;color:#fff;font-weight:700;font-size:18px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${(c.name || "U").charAt(0).toUpperCase()}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:15.5px;color:#0f172a;">${c.name}</div>
            <div style="font-size:13px;color:#008069;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">✓✓ ${c.lastText}</div>
          </div>
        </div>
        <div style="font-size:11.5px;color:#64748b;margin-left:8px;">${c.timeStr}</div>
      </div>`
      )
      .join("");
  }

  // B. Find Friends & IDs (+ वाले पेज) में असली लाइव सर्च
  function handleFindFriendsPage(sock, myName, myUser) {
    if (!(document.body.innerText || "").includes("Find Friends & IDs")) return;
    const inp = document.querySelector("input");
    if (!inp) return;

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

    if (!inp.dataset.v10Search) {
      inp.dataset.v10Search = "1";
      inp.addEventListener("input", () => {
        const q = inp.value.trim();
        if (q) sock.emit("search_live_users", q);
        else {
          const h = document.getElementById("realFindFriendsList");
          if (h) h.innerHTML = "";
        }
      });
    }

    window.triggerRealFollow = function (toUser) {
      const pen = JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]");
      if (!pen.includes(toUser)) {
        pen.push(toUser);
        localStorage.setItem("cb_pending_" + myUser, JSON.stringify(pen));
      }
      sock.emit("send_follow_request", { from: myUser, fromName: myName, to: toUser });
      if (inp.value.trim()) sock.emit("search_live_users", inp.value.trim());
    };
  }

  // C. Notifications पेज में असली Accept / Decline कार्ड्स
  function handleNotificationsPage(sock, myName, myUser) {
    const txt = document.body.innerText || "";
    const savedReqs = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]");

    // घंटी (🔔) पर लाल डॉट दिखाना
    const bell = Array.from(document.querySelectorAll("button, a, div")).find(
      (el) => (el.innerText || "").trim() === "🔔"
    );
    if (bell) {
      const oldDot = bell.querySelector(".cb-bell-dot");
      if (savedReqs.length > 0 && !oldDot) {
        bell.style.position = "relative";
        const dot = document.createElement("span");
        dot.className = "cb-bell-dot";
        dot.style.cssText =
          "position:absolute;top:2px;right:2px;width:9px;height:9px;background:#ef4444;border-radius:50%;";
        bell.appendChild(dot);
      } else if (savedReqs.length === 0 && oldDot) {
        oldDot.remove();
      }
    }

    if (!txt.includes("Notifications") || !txt.includes("CHAT REQUESTS")) return;
    const label = Array.from(document.querySelectorAll("*")).find(
      (el) => el.children.length === 0 && (el.innerText || "").trim() === "CHAT REQUESTS"
    );
    if (!label) return;

    let box = document.getElementById("realChatReqList");
    if (!box) {
      box = document.createElement("div");
      box.id = "realChatReqList";
      box.style.cssText = "display:flex;flex-direction:column;gap:12px;margin:12px 0;";
      label.insertAdjacentElement("afterend", box);
    }

    const sig = JSON.stringify(savedReqs);
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig;

    box.innerHTML = savedReqs
      .map(
        (r) => `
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
      </div>`
      )
      .join("");

    window.acceptSavedNotif = function (fromUser, fromName) {
      const left = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]").filter(
        (x) => x.from !== fromUser
      );
      localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(left));
      const acc = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
      if (!acc.includes(fromUser)) {
        acc.push(fromUser);
        localStorage.setItem("cb_accepted_" + myUser, JSON.stringify(acc));
      }
      saveFriendCard(fromUser, fromName, "Tap to chat", "Now");
      sock.emit("accept_follow_request", { from: myUser, fromName: myName, to: fromUser });
      localStorage.setItem("active_chat_user", "@" + fromUser);
      

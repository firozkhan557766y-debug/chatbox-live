// CHATBOX MASTER GLOBAL ENGINE v11 (COMPLETE & COMPACT)
(function () {
  const css = document.createElement("style");
  css.innerHTML = `
    html, body { max-width:100vw!important; overflow-x:hidden!important; box-sizing:border-box!important; -webkit-tap-highlight-color:transparent!important; }
    a, button { text-decoration:none!important; }
    #cbFollowReqCard, #liveSearchDrop { display:none!important; }
  `;
  document.head.appendChild(css);

  const seenMsgIds = new Set();

  function getMe() {
    const name = localStorage.getItem("chatbox_name") || localStorage.getItem("userName") || localStorage.getItem("name") || "User";
    const raw = localStorage.getItem("chatbox_username") || localStorage.getItem("userHandle") || localStorage.getItem("username") || name;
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

  function handleFindFriends(sock, myName, myUser) {
    if (!(document.body.innerText || "").includes("Find Friends & IDs")) return;
    const inp = document.querySelector("input");
    if (!inp) return;
    const parentBox = inp.parentElement ? inp.parentElement.parentElement : null;
    if (parentBox) {
      Array.from(parentBox.children).forEach((el) => {
        if (el !== inp.parentElement && el.id !== "realFindFriendsList" && !(el.innerText || "").includes("Sync Phone Contacts")) {
          el.style.display = "none";
        }
      });
    }
    if (!inp.dataset.v11) {
      inp.dataset.v11 = "1";
      inp.addEventListener("input", () => {
        const q = inp.value.trim();
        if (q) sock.emit("search_live_users", q);
        else { const h = document.getElementById("realFindFriendsList"); if (h) h.innerHTML = ""; }
      });
    }
    window.triggerRealFollow = function (toUser) {
      const pen = JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]");
      if (!pen.includes(toUser)) { pen.push(toUser); localStorage.setItem("cb_pending_" + myUser, JSON.stringify(pen)); }
      sock.emit("send_follow_request", { from: myUser, fromName: myName, to: toUser });
      if (inp.value.trim()) sock.emit("search_live_users", inp.value.trim());
    };
  }

  function handleNotifications(sock, myName, myUser) {
    const txt = document.body.innerText || "";
    const savedReqs = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]");
    const bell = Array.from(document.querySelectorAll("button, a, div")).find((el) => (el.innerText || "").trim() === "🔔");
    if (bell) {
      const dot = bell.querySelector(".cb-bell-dot");
      if (savedReqs.length > 0 && !dot) {
        bell.style.position = "relative";
        const d = document.createElement("span");
        d.className = "cb-bell-dot";
        d.style.cssText = "position:absolute;top:2px;right:2px;width:9px;height:9px;background:#ef4444;border-radius:50%;";
        bell.appendChild(d);
      } else if (savedReqs.length === 0 && dot) dot.remove();
    }
    if (!txt.includes("Notifications") || !txt.includes("CHAT REQUESTS")) return;
    const label = Array.from(document.querySelectorAll("*")).find((el) => el.children.length === 0 && (el.innerText || "").trim() === "CHAT REQUESTS");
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
    box.innerHTML = savedReqs.map((r) => `
      <div style="background:#fff;padding:16px;border-radius:18px;box-shadow:0 4px 16px rgba(0,0,0,0.06);">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
          <div style="width:44px;height:44px;border-radius:50%;background:#e0f2fe;color:#0284c7;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:18px;">${(r.fromName || r.from || "U").charAt(0).toUpperCase()}</div>
          <div><div style="font-weight:800;font-size:15px;color:#0f172a;">@${r.from}</div><div style="font-size:13px;color:#64748b;">${r.fromName || r.from} wants to chat with you.</div></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button onclick="window.acceptSavedNotif('${r.from}','${r.fromName || r.from}')" style="background:linear-gradient(90deg,#10b981,#2563eb);color:#fff;border:none;padding:11px;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;">✓ Accept</button>
          <button onclick="window.declineSavedNotif('${r.from}')" style="background:#fef2f2;color:#ef4444;border:none;padding:11px;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;">✕ Decline</button>
        </div>
      </div>`).join("");
    window.acceptSavedNotif = function (fromUser, fromName) {
      localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(savedReqs.filter((x) => x.from !== fromUser)));
      const acc = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
      if (!acc.includes(fromUser)) { acc.push(fromUser); localStorage.setItem("cb_accepted_" + myUser, JSON.stringify(acc)); }
      saveFriendCard(fromUser, fromName, "Tap to chat", "Now");
      sock.emit("accept_follow_request", { from: myUser, fromName: myName, to: fromUser });
      localStorage.setItem("active_chat_user", "@" + fromUser);
      localStorage.setItem("active_chat_name", fromName);
      location.href = "for.html";
    };
    window.declineSavedNotif = function (fromUser) {
      localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(savedReqs.filter((x) => x.from !== fromUser)));
      box.dataset.sig = "";
    };
  }

  function showIncomingCall(sock, callData) {
    if (document.getElementById("waIncomingCallScreen")) return;
    const m = document.createElement("div");
    m.id = "waIncomingCallScreen";
    m.style.cssText = "position:fixed;inset:0;background:linear-gradient(180deg,#075e54,#111b21);color:#fff;z-index:9999999;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:60px 20px;";
    m.innerHTML = `<div style="text-align:center;"><div style="font-size:13px;opacity:0.8;">WHATSAPP ${callData.type === "video" ? "VIDEO" : "VOICE"} CALL</div><div style="width:90px;height:90px;border-radius:50%;background:#25d366;color:#000;font-size:36px;font-weight:800;display:flex;align-items:center;justify-content:center;margin:24px auto;">${(callData.fromName || "U").charAt(0).toUpperCase()}</div><h2>${callData.fromName || callData.from}</h2><p style="opacity:0.75;">Ringing...</p></div><div style="display:flex;gap:50px;"><button id="waDecCall" style="width:64px;height:64px;border-radius:50%;background:#ef4444;color:#fff;border:none;font-size:24px;">✕</button><button id="waAccCall" style="width:64px;height:64px;border-radius:50%;background:#22c55e;color:#fff;border:none;font-size:24px;">📞</button></div>`;
    document.body.appendChild(m);
    document.getElementById("waDecCall").onclick = () => { sock.emit("end_call", { to: callData.from }); m.remove(); };
    document.getElementById("waAccCall").onclick = () => {
      localStorage.setItem("active_chat_user", "@" + callData.from);
      localStorage.setItem("active_chat_name", callData.fromName || callData.from);
      localStorage.setItem("incoming_webrtc_offer", JSON.stringify(callData));
      m.remove();
      location.href = "for.html";
    };
  }

  function boot() {
    if (typeof io === "undefined") return;
    const sock = window.socket || (window.socket = io());
    const { name: myName, user: myUser } = getMe();
    if (!myUser) return;
    sock.emit("register_live_user", { name: myName, username: myUser });
    sock.emit("check_pending_requests", myUser);
    sock.emit("sync_my_messages", myUser);
    handleFindFriends(sock, myName, myUser);
    handleNotifications(sock, myName, myUser);

    if (sock._v11Bound) return;
    sock._v11Bound = true;

    sock.on("search_live_results", (list) => {
      const fInp = document.querySelector("input");
      if (!fInp || !(document.body.innerText || "").includes("Find Friends & IDs")) return;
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
      if (!others.length) { host.innerHTML = `<div style="background:#fff;padding:14px;border-radius:16px;text-align:center;color:#64748b;font-size:13.5px;">No user found for "${q}"</div>`; return; }
      const acc = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
      const pen = JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]");
      host.innerHTML = others.map((u) => {
        
              let btn = <button type="button" onclick="window.triggerRealFollow('${u.username}')" style="background:#1d9bf0;color:#fff;border:none;padding:8px 18px;border-radius:20px;font-size:13px;font-weight:700;">+ Follow</button>;
if (acc.includes(u.username)) btn = <button type="button" onclick="localStorage.setItem('active_chat_user','@${u.username}');localStorage.setItem('active_chat_name','${u.name}');location.href='for.html';" style="background:#008069;color:#fff;border:none;padding:8px 18px;border-radius:20px;font-size:13px;font-weight:700;">Message</button>;
else if (pen.includes(u.username)) btn = <button type="button" disabled style="background:#e2e8f0;color:#475569;border:none;padding:8px 16px;border-radius:20px;font-size:13px;font-weight:700;">Requested ⏳</button>;
return <div style="background:#fff;padding:14px 16px;border-radius:18px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 4px 14px rgba(0,0,0,0.06);"><div style="display:flex;align-items:center;gap:12px;"><div style="width:44px;height:44px;border-radius:12px;background:#e0f2fe;color:#0284c7;font-weight:800;font-size:18px;display:flex;align-items:center;justify-content:center;">${(u.name || "U").charAt(0).toUpperCase()}</div><div><div style="font-weight:700;font-size:15px;color:#0f172a;">${u.name}</div><div style="font-size:12.5px;color:#64748b;">@${u.username}</div></div></div>${btn}</div>;
}).join("");
});
sock.on("incoming_follow_request", (req) => {
if (!req || !req.from || req.from === myUser) return;
const list = JSON.parse(localStorage.getItem("cb_saved_notifs_" + myUser) || "[]");
if (!list.some((r) => r.from === req.from)) { list.push(req); localStorage.setItem("cb_saved_notifs_" + myUser, JSON.stringify(list)); }
handleNotifications(sock, myName, myUser);
});
sock.on("follow_request_accepted", (d) => {
if (!d || !d.by) return;
localStorage.setItem("cb_pending_" + myUser, JSON.stringify(JSON.parse(localStorage.getItem("cb_pending_" + myUser) || "[]").filter((u) => u !== d.by)));
const acc = JSON.parse(localStorage.getItem("cb_accepted_" + myUser) || "[]");
if (!acc.includes(d.by)) { acc.push(d.by); localStorage.setItem("cb_accepted_" + myUser, JSON.stringify(acc)); }
saveFriendCard(d.by, d.byName, "Tap to chat", "Now");
});
function onMsg(msg) {
if (!msg || !msg.from) return;
if (msg.id && seenMsgIds.has(msg.id)) return;
if (msg.id) seenMsgIds.add(msg.id);
const sender = msg.from.toLowerCase().replace("@", "").trim();
if (sender === myUser) return;
saveFriendCard(sender, msg.fromName || sender, msg.text, msg.time);
const k = "cb_final_msgs_" + sender;
const arr = JSON.parse(localStorage.getItem(k) || "[]");
arr.push({ id: msg.id, text: msg.text, time: msg.time });
localStorage.setItem(k, JSON.stringify(arr));
}
sock.on("receive_private_message", onMsg);
sock.on("bulk_receive_messages", (arr) => (arr || []).forEach(onMsg));
sock.on("incoming_call", (c) => showIncomingCall(sock, c));
}
window.cbSaveFriendCard = saveFriendCard;
setInterval(boot, 800);
})();                  

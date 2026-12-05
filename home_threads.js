(function () {
  if (window.__CB_HOME_THREADS__) return;
  window.__CB_HOME_THREADS__ = true;

  // 1. Inject Full-Screen DP Viewer Modal
  const modal = document.createElement("div");
  modal.id = "waDpViewer";
  modal.style.cssText = "display:none;position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:99999;flex-direction:column;justify-content:center;align-items:center;font-family:sans-serif;";
  modal.innerHTML = `
    <div style="position:absolute;top:0;left:0;right:0;height:56px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;color:#fff;background:rgba(0,0,0,0.5);">
      <span id="waDpViewerName" style="font-size:18px;font-weight:700;">Profile Photo</span>
      <button onclick="document.getElementById('waDpViewer').style.display='none'" style="background:none;border:none;color:#fff;font-size:28px;cursor:pointer;">&times;</button>
    </div>
    <img id="waDpViewerImg" src="" style="max-width:92vw;max-height:76vh;border-radius:12px;object-fit:contain;" />
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.style.display = "none"; };
  document.body.appendChild(modal);

  window.openFullDp = function (e, dp, name) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (!dp) return;
    document.getElementById("waDpViewerName").innerText = name || "Profile Photo";
    document.getElementById("waDpViewerImg").src = dp;
    document.getElementById("waDpViewer").style.display = "flex";
  };

  // Clear old corrupted Date.now() seen locks if any
  try {
    const oldSeen = JSON.parse(localStorage.getItem("cb_seen_counts") || "{}");
    if (Object.values(oldSeen).some(v => Number(v) > 100000)) {
      localStorage.removeItem("cb_seen_counts");
    }
  } catch (e) {}

  const uObj = JSON.parse(localStorage.getItem("cb_user") || localStorage.getItem("currentUser") || "{}");
  const myIds = [...new Set([
    localStorage.getItem("chatbox_user"),
    uObj.username, uObj.user, uObj.phone,
    localStorage.getItem("cb_username"), localStorage.getItem("cb_phone"),
    localStorage.getItem("username"), localStorage.getItem("phone")
  ].map(x => String(x || "").toLowerCase().trim()).filter(Boolean))];

  // Place thread container right below Smart AI row
  let box = document.getElementById("liveSyncedThreads");
  if (!box) {
    box = document.createElement("div");
    box.id = "liveSyncedThreads";
    box.style.cssText = "display:flex;flex-direction:column;width:100%;background:#fff;";
    const aiRow = Array.from(document.querySelectorAll("div")).find(el => el.innerText && el.innerText.includes("Smart AI") && el.offsetHeight > 45 && el.offsetHeight < 110);
    if (aiRow && aiRow.parentNode) aiRow.parentNode.insertBefore(box, aiRow.nextSibling);
    else document.body.appendChild(box);
  }

  window.openSyncedChat = function (peer, name, dp) {
    const k = peer.toLowerCase();
    const seenMap = JSON.parse(localStorage.getItem("cb_seen_counts") || "{}");
    const totalMap = JSON.parse(localStorage.getItem("cb_total_in_counts") || "{}");
    seenMap[k] = Number(totalMap[k] || 0);
    localStorage.setItem("cb_seen_counts", JSON.stringify(seenMap));

    localStorage.setItem("activeChatUser", peer);
    localStorage.setItem("activeChatName", name);
    localStorage.setItem("cb_active_chat_user", peer);
    localStorage.setItem("cb_active_chat_name", name);
    if (dp) localStorage.setItem("activeChatDp", dp);
    location.href = "for.html?user=" + encodeURIComponent(peer) + "&name=" + encodeURIComponent(name);
  };

  function matchUser(users, peer, name) {
    const p = String(peer || "").toLowerCase().trim();
    const n = String(name || "").toLowerCase().trim();
    return users.find(u => {
      const keys = [u.username, u.user, u.phone, u.name].map(v => String(v || "").toLowerCase().trim()).filter(Boolean);
      return (p && keys.includes(p)) || (n && keys.includes(n));
    });
  }

  function renderThreads(list) {
    if (!list.length) return;
    box.innerHTML = list.map(t => {
      const peer = String(t.user || t.username || t.phone || "").trim();
      const name = String(t.name || peer || "User").trim();
      const dp = t.dp || "";
      const unread = Number(t.unread || 0);
      const rawLast = String(t.lastMsg || t.text || "Tap to chat").trim();
      const subText = unread > 1 ? `${unread}+ new msgs` : rawLast;
      const time = String(t.time || "Now").trim();

      const av = dp
        ? `<img src="${dp}" style="width:100%;height:100%;object-fit:cover;">`
        : (name[0] || "U").toUpperCase();

      return `
        <div onclick="openSyncedChat('${peer.replace(/'/g, "")}','${name.replace(/'/g, "")}','${dp}')" style="display:flex;align-items:center;gap:14px;padding:12px 16px;border-bottom:1px solid #f0f2f5;cursor:pointer;background:#fff;">
          <div onclick="openFullDp(event,'${dp}','${name.replace(/'/g, "")}')" style="width:50px;height:50px;border-radius:50%;background:#dfe5e7;color:#54656f;font-size:19px;font-weight:700;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;">${av}</div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:16px;font-weight:600;color:#111b21;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${name}</span>
              <span style="font-size:12px;color:${unread > 0 ? '#00a884' : '#667781'};font-weight:${unread > 0 ? '700' : '500'};">${time}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:3px;gap:8px;">
              <div style="font-size:13.5px;color:${unread > 0 ? '#008069' : '#667781'};font-weight:${unread > 0 ? '700' : '400'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${subText}</div>
              ${unread > 0 ? `<span style="background:#25d366;color:#fff;font-size:11px;font-weight:700;min-width:20px;height:20px;padding:0 6px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${unread}</span>` : ""}
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  async function pullHomeThreads() {
    const localRecents = JSON.parse(localStorage.getItem("cb_recent_chats") || "[]");
    const seenMap = JSON.parse(localStorage.getItem("cb_seen_counts") || "{}");
    const totalMap = JSON.parse(localStorage.getItem("cb_total_in_counts") || "{}");
    const map = {};

    localRecents.forEach(r => {
      const k = String(r.user || r.username || "").toLowerCase().trim();
      if (k && !map[k]) map[k] = { ...r, unread: 0 };
    });

    try {
      const uRes = await fetch("/api/all_users").then(r => r.json()).catch(() => ({ users: [] }));
      const users = Array.isArray(uRes.users) ? uRes.users : [];

      users.forEach(u => {
        const uKeys = [u.username, u.user, u.phone].map(v => String(v || "").toLowerCase().trim()).filter(Boolean);
        if (uKeys.some(k => myIds.includes(k))) {
          uKeys.forEach(k => { if (!myIds.includes(k)) myIds.push(k); });
        }
      });

      Object.keys(map).forEach(k => {
        const found = matchUser(users, k, map[k].name);
        if (found) {
          if (found.dp) map[k].dp = found.dp;
          if (found.name) map[k].name = found.name;
        }
      });

      let allMsgs = [];
      for (const id of myIds) {
        const mRes = await fetch("/api/pull_msg?u1=" + encodeURIComponent(id)).then(r => r.json()).catch(() => ({ messages: [] }));
        if (Array.isArray(mRes.messages)) allMsgs = allMsgs.concat(mRes.messages);
      }

      const seenIds = new Set();
      const incomingCounts = {};
      allMsgs.forEach(m => {
        const mid = m.id || (m.from + "_" + m.to + "_" + m.time + "_" + m.text);
        if (seenIds.has(mid)) return;
        seenIds.add(mid);

        const fromId = String(m.from || "").toLowerCase().trim();
        const toId = String(m.to || "").toLowerCase().trim();
        const isMe = myIds.includes(fromId);
        const peerRaw = isMe ? toId : fromId;
        if (!peerRaw || myIds.includes(peerRaw)) return;

        const found = matchUser(users, peerRaw, map[peerRaw]?.name);
        const peer = Object.keys(map).find(k => {
          const f2 = matchUser(users, k, map[k]?.name);
          return k === peerRaw || (found && f2 && found.username === f2.username);
        }) || peerRaw;

        if (!isMe) incomingCounts[peer] = (incomingCounts[peer] || 0) + 1;
        map[peer] = {
          user: peer,
          name: (found && found.name) || (map[peer] && map[peer].name) || peer,
          dp: (found && found.dp) || (map[peer] && map[peer].dp) || "",
          lastMsg: m.text || (m.media ? "Photo" : "Message"),
          time: m.time || "Now",
          unread: 0
        };
      });

      Object.keys(incomingCounts).forEach(peer => {
        totalMap[peer] = incomingCounts[peer];
        const prevSeen = Number(seenMap[peer] || 0);
        if (map[peer]) map[peer].unread = Math.max(0, incomingCounts[peer] - prevSeen);
      });
      localStorage.setItem("cb_total_in_counts", JSON.stringify(totalMap));

      const merged = Object.values(map);
      if (merged.length) {
        localStorage.setItem("cb_recent_chats", JSON.stringify(merged));
        renderThreads(merged);
      }
    } catch (e) {
      renderThreads(Object.values(map));
    }
  }

  pullHomeThreads();
  setInterval(pullHomeThreads, 2000);
})();
                                                                           

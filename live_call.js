(function () {
  if (window.__CB_LIVE_CALL_INIT__) return;
  window.__CB_LIVE_CALL_INIT__ = true;
  const me = JSON.parse(localStorage.getItem("cb_user") || localStorage.getItem("currentUser") || "{}");
    const myId = String(
    localStorage.getItem("chatbox_user") || me.username || me.user || me.phone ||
    localStorage.getItem("cb_username") || localStorage.getItem("username") ||
    localStorage.getItem("cb_phone") || localStorage.getItem("phone") || ""
  ).trim();
  const myName = String(
    localStorage.getItem("chatbox_name") || me.name || localStorage.getItem("cb_name") || myId || "User"
  ).trim();
  

    // Auto-sync EVERY signed-up user to server so ALL users see them immediately
  if (myId && myId !== "me") {
    fetch("/api/quick_register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: myId,
        name: myName,
        phone: me.phone || localStorage.getItem("chatbox_phone") || myId,
        dp: me.dp || localStorage.getItem("cb_dp") || ""
      })
    }).catch(() => {});
  }
  
  
  
  // Inject Call UI (Incoming Ring Popup + Live WebRTC Video/Audio Screen)
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div id="cbIncomingModal" style="display:none;position:fixed;inset:0;background:rgba(11,20,26,0.96);color:#fff;z-index:9999;flex-direction:column;justify-content:space-between;align-items:center;padding:60px 24px 54px;font-family:sans-serif;">
      <div style="text-align:center;">
        <div style="font-size:12px;color:#00a884;letter-spacing:1px;font-weight:700;">INCOMING CHATBOX CALL</div>
        <div id="cbIncAv" style="width:104px;height:104px;border-radius:50%;background:#202c33;margin:22px auto;display:flex;align-items:center;justify-content:center;font-size:38px;font-weight:700;">U</div>
        <div id="cbIncName" style="font-size:26px;font-weight:700;">Caller</div>
        <div id="cbIncType" style="font-size:15px;color:#8696a0;margin-top:6px;">Voice Call...</div>
      </div>
      <div style="display:flex;gap:54px;">
        <button id="cbDeclineBtn" style="width:66px;height:66px;border-radius:50%;border:none;background:#ef4444;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" style="transform:rotate(135deg)"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
        </button>
        <button id="cbAcceptBtn" style="width:66px;height:66px;border-radius:50%;border:none;background:#00a884;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
        </button>
      </div>
    </div>

    <div id="cbActiveCall" style="display:none;position:fixed;inset:0;background:#0b141a;color:#fff;z-index:10000;flex-direction:column;justify-content:space-between;align-items:center;padding:48px 20px 42px;font-family:sans-serif;">
      <video id="cbRemoteVid" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none;"></video>
      <video id="cbLocalVid" autoplay playsinline muted style="position:absolute;right:14px;top:64px;width:104px;height:146px;border-radius:12px;object-fit:cover;border:2px solid #fff;z-index:3;display:none;"></video>
      <audio id="cbRemoteAudio" autoplay></audio>
      <div style="position:relative;z-index:2;text-align:center;">
        <div style="font-size:11px;opacity:0.8;letter-spacing:0.6px;">END-TO-END ENCRYPTED</div>
        <div id="cbActAv" style="width:96px;height:96px;border-radius:50%;background:#202c33;margin:16px auto;display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:700;">U</div>
        <div id="cbActName" style="font-size:24px;font-weight:700;">Contact</div>
        <div id="cbActStatus" style="font-size:15px;color:#00a884;margin-top:6px;">Calling...</div>
      </div>
      <div style="position:relative;z-index:2;background:#1f2c34;padding:14px 24px;border-radius:36px;display:flex;align-items:center;gap:22px;">
        <button id="cbMuteToggle" style="width:50px;height:50px;border-radius:50%;border:none;background:rgba(255,255,255,0.14);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>
        </button>
        <button id="cbHangupBtn" style="width:56px;height:56px;border-radius:50%;border:none;background:#ef4444;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" style="transform:rotate(135deg)"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);

  let socket = window.socket || (typeof io !== "undefined" ? io() : null);
  let pc = null, localStream = null, peerId = "", timerInt = null, secs = 0, ringOsc = null, incomingData = null;

  function startRingtone() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      ringOsc = setInterval(() => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = 440;
        g.gain.setValueAtTime(0.08, ctx.currentTime);
        o.connect(g); g.connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 0.4);
      }, 1200);
    } catch (e) {}
  }

  function stopRingtone() {
    if (ringOsc) { clearInterval(ringOsc); ringOsc = null; }
  }

  function startTimer() {
    clearInterval(timerInt);
    secs = 0;
    timerInt = setInterval(() => {
      secs++;
      const m = String(Math.floor(secs / 60)).padStart(2, "0");
      const s = String(secs % 60).padStart(2, "0");
      document.getElementById("cbActStatus").innerText = m + ":" + s;
    }, 1000);
  }

  function cleanupCall(notifyPeer) {
    stopRingtone();
    clearInterval(timerInt);
    if (notifyPeer && socket && peerId) socket.emit("call_end", { to: peerId, from: myId });
    if (localStream) { localStream.getTracks().forEach(t => t.stop()); localStream = null; }
    if (pc) { pc.close(); pc = null; }
    document.getElementById("cbIncomingModal").style.display = "none";
    document.getElementById("cbActiveCall").style.display = "none";
    peerId = "";
  }

  function createPC(targetId, isVideo) {
            const sHost = ["stun", "l", "google", "com"].join(".");
        const tHost = ["a", "relay", "metered", "ca"].join(".");
    const conn = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:" + sHost + ":19302" },
        { urls: "turn:" + tHost + ":80", username: "e8dd65b92f62d3e365b0789b", credential: "uWdWNmkhvyqTEEaO" },
        { urls: "turn:" + tHost + ":443", username: "e8dd65b92f62d3e365b0789b", credential: "uWdWNmkhvyqTEEaO" },
        { urls: "turns:" + tHost + ":443?transport=tcp", username: "e8dd65b92f62d3e365b0789b", credential: "uWdWNmkhvyqTEEaO" }
      ]
    });
    
    
    
    conn.onicecandidate = (e) => {
      if (e.candidate && socket) socket.emit("call_ice", { to: targetId, from: myId, candidate: e.candidate });
    };
    conn.ontrack = (e) => {
      const stream = e.streams[0];
      if (isVideo) {
        const rv = document.getElementById("cbRemoteVid");
        rv.srcObject = stream; rv.style.display = "block";
      } else {
        document.getElementById("cbRemoteAudio").srcObject = stream;
      }
    };
    return conn;
  }

  window.startLiveCall = async function (targetId, targetName, type) {
    if (!targetId) return alert("Select a valid contact first!");
    peerId = String(targetId).trim();
    const isVideo = type === "video";

    document.getElementById("cbActName").innerText = targetName || peerId;
    document.getElementById("cbActAv").innerText = (targetName || peerId)[0].toUpperCase();
    document.getElementById("cbActStatus").innerText = "Calling...";
    document.getElementById("cbActiveCall").style.display = "flex";
    document.getElementById("cbRemoteVid").style.display = "none";

    try {
      localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: isVideo });
      if (isVideo) {
        const lv = document.getElementById("cbLocalVid");
        lv.srcObject = localStream; lv.style.display = "block";
      } else {
        document.getElementById("cbLocalVid").style.display = "none";
      }

      pc = createPC(peerId, isVideo);
      localStream.getTracks().forEach(tr => pc.addTrack(tr, localStream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      if (socket) {
        socket.emit("call_offer", { to: peerId, from: myId, fromName: myName, type, offer });
      }

      const logs = JSON.parse(localStorage.getItem("cb_call_logs") || "[]");
      logs.unshift({ name: targetName || peerId, targetId: peerId, type, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), dur: isVideo ? "Video call" : "Voice call" });
      localStorage.setItem("cb_call_logs", JSON.stringify(logs.slice(0, 30)));
    } catch (err) {
      alert("Microphone/Camera permission needed: " + err.message);
      cleanupCall(false);
    }
  };

  if (socket) {
    if (myId) socket.emit("register_call_user", myId);
    socket.on("connect", () => { if (myId) socket.emit("register_call_user", myId); });
    // Auto-register current user into live directory & sync contacts
    if (myId) {
      socket.emit("register_live_user", {
        username: myId,
        user: myId,
        name: myName,
        phone: me.phone || myId,
        dp: me.dp || localStorage.getItem("cb_dp") || ""
      });
      socket.emit("search_live_users", "");
    }
    socket.on("search_live_results", (list) => {
      
      if (Array.isArray(list) && list.length) {
        const others = list.filter(u => String(u.username || u.user || u.phone) !== myId);
        if (others.length) {
          localStorage.setItem("cb_contacts", JSON.stringify(others));
          if (typeof renderCalls === "function") renderCalls();
        }
      }
    });
    
    socket.on("incoming_call", (data) => {
      incomingData = data;
      peerId = String(data.from || "").trim();
      document.getElementById("cbIncName").innerText = data.fromName || peerId;
      document.getElementById("cbIncAv").innerText = (data.fromName || peerId)[0].toUpperCase();
      document.getElementById("cbIncType").innerText = data.type === "video" ? "Incoming Video Call..." : "Incoming Voice Call...";
      document.getElementById("cbIncomingModal").style.display = "flex";
      startRingtone();
    });

    socket.on("call_answered", async (data) => {
      if (pc && data.answer) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        startTimer();
      }
    });

    socket.on("call_ice_candidate", async (data) => {
      if (pc && data.candidate) {
        try { await pc.addIceCandidate(new RTCIceCandidate(data.candidate)); } catch (e) {}
      }
    });

    socket.on("call_ended", () => cleanupCall(false));
  }

  document.getElementById("cbDeclineBtn").onclick = () => cleanupCall(true);
  document.getElementById("cbHangupBtn").onclick = () => cleanupCall(true);
  document.getElementById("cbMuteToggle").onclick = function () {
    const muted = this.classList.toggle("muted");
    this.style.background = muted ? "#fff" : "rgba(255,255,255,0.14)";
    this.style.color = muted ? "#111b21" : "#fff";
    if (localStream) localStream.getAudioTracks().forEach(t => { t.enabled = !muted; });
  };

  document.getElementById("cbAcceptBtn").onclick = async () => {
    stopRingtone();
    if (!incomingData) return;
    const isVideo = incomingData.type === "video";
    document.getElementById("cbIncomingModal").style.display = "none";
    document.getElementById("cbActName").innerText = incomingData.fromName || peerId;
    document.getElementById("cbActAv").innerText = (incomingData.fromName || peerId)[0].toUpperCase();
    document.getElementById("cbActiveCall").style.display = "flex";

    try {
      localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: isVideo });
      if (isVideo) {
        const lv = document.getElementById("cbLocalVid");
        lv.srcObject = localStream; lv.style.display = "block";
      }
      pc = createPC(peerId, isVideo);
      localStream.getTracks().forEach(tr => pc.addTrack(tr, localStream));
      await pc.setRemoteDescription(new RTCSessionDescription(incomingData.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      if (socket) socket.emit("call_answer", { to: peerId, from: myId, answer });
      startTimer();
    } catch (e) {
      cleanupCall(true);
    }
  };
    // Auto-connect calls.html & for.html call buttons directly to 2-way WebRTC
  window.startCall = function (name, type) {
    const contacts = JSON.parse(localStorage.getItem("cb_contacts") || "[]");
    const found = contacts.find(c => (c.name || "").toLowerCase() === String(name || "").toLowerCase());
    const targetId = (found && (found.username || found.user || found.phone)) || name;
    window.startLiveCall(targetId, name, type || "audio");
  };

  document.addEventListener("click", function (e) {
    const btn = e.target.closest("[data-call], .call-audio, .call-video, #audioCallBtn, #videoCallBtn");
    if (!btn) return;
    const isVid = btn.dataset.call === "video" || btn.classList.contains("call-video") || btn.id === "videoCallBtn";
    const peer = localStorage.getItem("cb_active_chat_user") || new URLSearchParams(location.search).get("user") || document.getElementById("chatPeerName")?.innerText || "";
    const peerName = localStorage.getItem("cb_active_chat_name") || document.getElementById("chatPeerName")?.innerText || peer;
    if (peer) {
      e.preventDefault();
      e.stopPropagation();
      window.startLiveCall(peer, peerName, isVid ? "video" : "audio");
    }
  }, true);
    // Global Presence Heartbeat across all pages
  function sendPresence(isOnline) {
    const u = JSON.parse(localStorage.getItem("cb_user") || "{}");
    const uid = localStorage.getItem("chatbox_user") || u.username || u.user || u.phone || localStorage.getItem("cb_username") || localStorage.getItem("cb_phone") || "";
    if (!uid) return;
    const payload = JSON.stringify({ user: uid, online: isOnline });
    if (!isOnline && navigator.sendBeacon) {
      navigator.sendBeacon("/api/heartbeat", new Blob([payload], { type: "application/json" }));
    } else {
      fetch("/api/heartbeat", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
    }
  }
  sendPresence(true);
  setInterval(() => { if (!document.hidden) sendPresence(true); }, 5000);
  document.addEventListener("visibilitychange", () => sendPresence(!document.hidden));
  window.addEventListener("pagehide", () => sendPresence(false));
  
})();

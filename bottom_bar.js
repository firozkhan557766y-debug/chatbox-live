(function () {
  // 1. CSS इंजेक्ट करें
  const style = document.createElement("style");
  style.textContent = `
    body { padding-bottom: 72px !important; transition: opacity 0.12s ease; }
    .cb-bot-bar {
      position: fixed;
      bottom: 0; left: 0; right: 0;
      height: 68px;
      background: #ffffff;
      border-top: 1px solid #e9edef;
      display: flex;
      justify-content: space-around;
      align-items: center;
      padding: 4px 6px 8px;
      z-index: 99999;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .cb-nav-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      color: #111b21;
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    .cb-nav-pill {
      position: relative;
      padding: 4px 18px;
      border-radius: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.18s ease, transform 0.15s ease;
    }
    .cb-nav-item:active .cb-nav-pill { transform: scale(0.94); }
    .cb-nav-item.active { font-weight: 800; }
        .cb-nav-item.active .cb-nav-pill {
      background: #d6f1fa !important;
      color: #0369a1 !important;
    }
    .cb-badge, .cb-dot {
      background: #0284c7 !important;
    }
    .btn-main, .sync-btn, .fab-chat, .new-fab, .fab {
      background: linear-gradient(135deg, #bce8f5 0%, #8ad4eb 100%) !important;
      color: #0f172a !important;
      border: 1px solid #bae6fd !important;
      font-weight: 800 !important;
    }
    .tab-btn.active, .pill-tab.active, .chip-tab.active, .f-pill.active, .tab.active, .filter-chip.active {
      background: #d6f1fa !important;
      color: #0369a1 !important;
      border-color: #bae6fd !important;
    }
    
    .cb-badge {
      position: absolute;
      top: -2px; right: 8px;
      background: #25d366; color: #ffffff;
      font-size: 10px; font-weight: 800;
      min-width: 17px; height: 17px;
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      padding: 0 4px; border: 1.5px solid #ffffff;
    }
    .cb-dot {
      position: absolute;
      top: 2px; right: 12px;
      width: 9px; height: 9px;
      background: #bce8f5; border-radius: 50%;
      border: 1.5px solid #ffffff;
    }
  `;
  document.head.appendChild(style);

  // 2. बिना बॉटम बार गायब हुए स्मूद पेज स्विच (SPA Swap)
    async function smoothNavigate(targetUrl) {
    const curPath = location.pathname.toLowerCase();
    if (curPath.endsWith(targetUrl.toLowerCase())) return;

    try {
      const res = await fetch(targetUrl);
      if (!res.ok) { location.href = targetUrl; return; }
      const htmlText = await res.text();
      const doc = new DOMParser().parseFromString(htmlText, "text/html");

      const existingBar = document.querySelector(".cb-bot-bar");
      const oldStyles = Array.from(document.head.querySelectorAll("style:not(#cb-bar-style), link[rel='stylesheet']"));

      // पहले नए स्टाइल जोड़ें ताकि पेज कभी बिना स्टाइल के न दिखे
      doc.head.querySelectorAll("style, link[rel='stylesheet']").forEach(el => {
        const clone = el.cloneNode(true);
        clone.setAttribute("data-spa-style", "1");
        document.head.appendChild(clone);
      });

      document.title = doc.title || document.title;
      document.body.innerHTML = doc.body.innerHTML;
      document.querySelectorAll(".bot-bar, .cb-bot-bar").forEach(el => el.remove());
      if (existingBar) document.body.appendChild(existingBar);

      // अब पुराने स्टाइल हटाएँ
      oldStyles.forEach(s => s.remove());

      history.pushState(null, "", targetUrl);
      updateActiveTab(targetUrl);

      doc.querySelectorAll("script").forEach(oldScript => {
        const src = oldScript.getAttribute("src") || "";
        if (src.includes("bottom_bar.js")) return;
        const s = document.createElement("script");
        if (src) s.src = src;
        else s.textContent = oldScript.textContent;
        document.body.appendChild(s);
      });
    } catch (e) {
      location.href = targetUrl;
    }
  }


  function getUnreadTotal() {
    let unreadTotal = 0;
    try {
      const seen = JSON.parse(localStorage.getItem("cb_seen_in_counts") || "{}");
      const total = JSON.parse(localStorage.getItem("cb_total_in_counts") || "{}");
      Object.keys(total).forEach(k => {
        const diff = Number(total[k] || 0) - Number(seen[k] || 0);
        if (diff > 0) unreadTotal += diff;
      });
    } catch (e) {}
    return unreadTotal;
  }

  function updateActiveTab(urlOverride) {
    const p = (urlOverride || location.pathname).toLowerCase();
    const isChats = p.includes("third.html") || p === "/" || p.endsWith("/");
    const isHub = p.includes("smart_hub.html");
    const isUpdates = p.includes("status.html");
    const isTools = p.includes("setting.html") || p.includes("new_chat.html");
    const unread = getUnreadTotal();

    const tabs = [
      {
        label: "Chats",
        href: "third.html",
        active: isChats,
        badge: unread > 0 ? unread : "",
        svg: isChats
          ? `<svg width="22" height="22" viewBox="0 0 24 24" fill="#005c4b"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/><line x1="7" y1="8" x2="17" y2="8" stroke="#d9fdd3" stroke-width="2" stroke-linecap="round"/><line x1="7" y1="12" x2="13" y2="12" stroke="#d9fdd3" stroke-width="2" stroke-linecap="round"/></svg>`
          : `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111b21" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="12" x2="13" y2="12"/></svg>`
      },
      {
        label: "Smart Hub",
        href: "smart_hub.html",
        active: isHub,
        svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="${isHub ? '#005c4b' : 'none'}" stroke="${isHub ? '#005c4b' : '#111b21'}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`
      },
      {
        label: "Updates",
        href: "status.html",
        active: isUpdates,
        svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${isUpdates ? '#005c4b' : '#111b21'}" stroke-width="2"><circle cx="12" cy="12" r="9" stroke-dasharray="16 4"/><circle cx="12" cy="12" r="4.5"/></svg>`
      },
      {
        label: "Tools",
        href: "setting.html",
        active: isTools,
        dot: true,
        svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="${isTools ? '#005c4b' : 'none'}" stroke="${isTools ? '#005c4b' : '#111b21'}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l2-5h14l2 5"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 11v9h14v-9"/><rect x="9" y="14" width="6" height="6"/></svg>`
      }
    ];

    let bar = document.querySelector(".cb-bot-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "cb-bot-bar";
      document.body.appendChild(bar);
    }

    bar.innerHTML = tabs.map(t => `
      <div class="cb-nav-item ${t.active ? 'active' : ''}" data-href="${t.href}">
        <div class="cb-nav-pill">
          ${t.svg}
          ${t.badge ? `<span class="cb-badge">${t.badge}</span>` : ""}
          ${t.dot ? `<span class="cb-dot"></span>` : ""}
        </div>
        <span>${t.label}</span>
      </div>
    `).join("");

    bar.querySelectorAll(".cb-nav-item").forEach(el => {
      el.onclick = () => smoothNavigate(el.getAttribute("data-href"));
    });
  }

  style.id = "cb-bar-style";
  window.addEventListener("popstate", () => location.reload());

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => updateActiveTab());
  } else {
    updateActiveTab();
  }
})();
// === INSTANT APP PRE-LOADER & BACKGROUND VAULT SYNC ===
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

(async function bgPreloadVault() {
  try {
    const [uRes, mRes] = await Promise.all([
      fetch("/api/all_users").then(r => r.json()).catch(() => null),
      fetch("/api/get_msgs").then(r => r.json()).catch(() => null)
    ]);
    if (uRes && uRes.ok && Array.isArray(uRes.users)) {
      localStorage.setItem("cb_users_cache_v1", JSON.stringify(uRes.users));
    }
    if (mRes && mRes.ok && Array.isArray(mRes.messages)) {
      const old = JSON.parse(localStorage.getItem("cb_chat_vault_v1") || "[]");
      const map = new Map();
      old.forEach(m => { if (m && m.id) map.set(String(m.id), m); });
      mRes.messages.forEach(m => { if (m && m.id) map.set(String(m.id), Object.assign({}, map.get(String(m.id)) || {}, m)); });
      const merged = Array.from(map.values()).sort((a, b) => Number(a.ts || 0) - Number(b.ts || 0));
      localStorage.setItem("cb_chat_vault_v1", JSON.stringify(merged.slice(-400)));
    }
  } catch (e) {}
})();
// === GLOBAL 100% TRANSPARENT 58PX SQUIRCLE CONIC-LASER LOADER ===
(function initGlobalSquircleLoader() {
  if (document.getElementById("cbGlobalLoader")) return;

  const st = document.createElement("style");
  st.textContent = `
    #cbGlobalLoader {
      position: fixed; inset: 0; z-index: 99999;
      background: transparent;
      pointer-events: none;
      display: none; align-items: center; justify-content: center;
      flex-direction: column; gap: 8px;
    }
    .cb-sq-box {
      position: relative; width: 58px; height: 58px; border-radius: 20px;
      padding: 3px; overflow: hidden; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 14px 32px rgba(3, 105, 161, 0.28);
    }
    .cb-sq-box::before {
      content: ""; position: absolute; width: 150%; height: 150%;
      background: conic-gradient(transparent 0deg, transparent 220deg, #0284c7 310deg, #38bdf8 360deg);
      animation: cbBorderSpin 1.05s linear infinite;
    }
    .cb-sq-inner {
      position: relative; width: 100%; height: 100%; border-radius: 17px;
      background: linear-gradient(145deg, #0f172a 0%, #0369a1 100%);
      display: flex; align-items: center; justify-content: center; z-index: 2;
    }
    @keyframes cbBorderSpin { to { transform: rotate(360deg); } }
    #cbGlobalLoaderTxt {
      font-size: 11px; font-weight: 800; color: #0369a1;
      background: rgba(255, 255, 255, 0.9);
      padding: 2px 10px; border-radius: 10px;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
    }
  `;
  document.head.appendChild(st);

  const box = document.createElement("div");
  box.id = "cbGlobalLoader";
  box.innerHTML = `
    <div class="cb-sq-box">
      <div class="cb-sq-inner">
        <svg width="24" height="24" viewBox="0 0 512 512">
          <path fill="#ffffff" fill-rule="evenodd" d="M 430 205 A 180 180 0 1 0 430 307 L 335 307 A 85 85 0 1 1 335 205 Z M 230 338 L 195 390 L 274 360 Z"/>
        </svg>
      </div>
    </div>
    <div id="cbGlobalLoaderTxt">Connecting...</div>
  `;
  document.body.appendChild(box);

  let activeCalls = 0;
  let showTimer = null;

  window.showCbLoader = function (label) {
    document.getElementById("cbGlobalLoaderTxt").innerText = label || "Connecting...";
    box.style.display = "flex";
  };

  window.hideCbLoader = function () {
    if (navigator.onLine) box.style.display = "none";
  };

  window.addEventListener("offline", () => window.showCbLoader("Reconnecting..."));
  window.addEventListener("online", () => window.hideCbLoader());
  if (!navigator.onLine) window.showCbLoader("No Network...");

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const url = String(args[0] || "");
    const isBgPoll = url.includes("/api/get_msgs") || url.includes("/api/all_users") || url.includes("/api/block_status") || url.includes("/api/mark_seen");
    if (!isBgPoll) {
      activeCalls++;
      clearTimeout(showTimer);
      showTimer = setTimeout(() => { if (activeCalls > 0) window.showCbLoader("Connecting..."); }, 320);
    }
    try {
      return await origFetch.apply(this, args);
    } finally {
      if (!isBgPoll) {
        activeCalls = Math.max(0, activeCalls - 1);
        if (activeCalls === 0) { clearTimeout(showTimer); window.hideCbLoader(); }
      }
    }
  };
})();

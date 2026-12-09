(function () {
  // 1. CSS इंजेक्ट करें
  const style = document.createElement("style");
  style.textContent = `
    body { padding-bottom: 72px !important; }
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
      z-index: 9999;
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
      transition: background 0.2s ease;
    }
    .cb-nav-item.active {
      font-weight: 800;
    }
    .cb-nav-item.active .cb-nav-pill {
      background: #d9fdd3;
    }
    .cb-badge {
      position: absolute;
      top: -2px;
      right: 8px;
      background: #25d366;
      color: #ffffff;
      font-size: 10px;
      font-weight: 800;
      min-width: 17px;
      height: 17px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 4px;
      border: 1.5px solid #ffffff;
    }
    .cb-dot {
      position: absolute;
      top: 2px;
      right: 12px;
      width: 9px;
      height: 9px;
      background: #25d366;
      border-radius: 50%;
      border: 1.5px solid #ffffff;
    }
  `;
  document.head.appendChild(style);

  // 2. वर्तमान पेज पहचानें
  const path = location.pathname.toLowerCase();
  const isChats = path.includes("third.html") || path === "/" || path.endsWith("/");
  const isHub = path.includes("smart_hub.html");
  const isUpdates = path.includes("status.html");
  const isTools = path.includes("setting.html") || path.includes("new_chat.html");

  // 3. चारों असली टैब्स (WhatsApp Business पिल डिज़ाइन)
  const tabs = [
    {
      label: "Chats",
      href: "third.html",
      active: isChats,
      badge: true,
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
      href: "settings.html",
      active: isTools,
      dot: true,
      svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="${isTools ? '#005c4b' : 'none'}" stroke="${isTools ? '#005c4b' : '#111b21'}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l2-5h14l2 5"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 11v9h14v-9"/><rect x="9" y="14" width="6" height="6"/></svg>`
    }
  ];

  // 4. पुराना बॉटम बार हटाकर नया लगाएँ
  function mountBar() {
    document.querySelectorAll(".bot-bar, .cb-bot-bar").forEach(el => el.remove());
    const bar = document.createElement("div");
    bar.className = "cb-bot-bar";

    // अनरीड चैट गिनती निकालें
    let unreadTotal = 0;
    try {
      const seen = JSON.parse(localStorage.getItem("cb_seen_in_counts") || "{}");
      const total = JSON.parse(localStorage.getItem("cb_total_in_counts") || "{}");
      Object.keys(total).forEach(k => {
        const diff = Number(total[k] || 0) - Number(seen[k] || 0);
        if (diff > 0) unreadTotal += diff;
      });
    } catch (e) {}

    tabs.forEach(t => {
      const item = document.createElement("div");
      item.className = "cb-nav-item" + (t.active ? " active" : "");
      item.onclick = () => { location.href = t.href; };

      const badgeHtml = (t.badge && unreadTotal > 0) ? `<span class="cb-badge">${unreadTotal}</span>` : "";
      const dotHtml = t.dot ? `<span class="cb-dot"></span>` : "";

      item.innerHTML = `
        <div class="cb-nav-pill">
          ${t.svg}
          ${badgeHtml}
          ${dotHtml}
        </div>
        <span>${t.label}</span>
      `;
      bar.appendChild(item);
    });

    document.body.appendChild(bar);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountBar);
  } else {
    mountBar();
  }
})();

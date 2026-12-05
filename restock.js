/* ==========================================================================
   StyleRack – Interactive Restock Alert System (localStorage + Live Notify)
   ========================================================================== */

"use strict";

window.StyleRackRestock = (() => {
  const STORAGE_KEY = "stylerack_restock_alerts_v1";
  let alerts = []; // [{ id, productId, size, contact, status: 'watching'|'restocked', createdAt }]

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      alerts = Array.isArray(parsed) ? parsed : [];
    } catch {
      alerts = [];
    }
    updateBadge();
  }

  function updateBadge() {
    const badge = document.getElementById("restockCountBadge");
    const headerCount = document.getElementById("restockDrawerCount");
    const watchingCount = alerts.length;
    const restockedCount = alerts.filter((a) => a.status === "restocked").length;
    if (badge) {
      badge.textContent = restockedCount > 0 ? `${restockedCount}!` : String(watchingCount);
      badge.classList.toggle("alert-hot", restockedCount > 0);
    }
    if (headerCount) {
      headerCount.textContent = `(${watchingCount})`;
    }
  }

  function getSoldOutSize(product) {
    if (!product || !product.restockSize) return null;
    const alreadyRestocked = alerts.some(
      (a) => a.productId === product.id && a.size === product.restockSize && a.status === "restocked"
    );
    return alreadyRestocked ? null : product.restockSize;
  }

  function hasAlert(productId, size) {
    return alerts.some((a) => a.productId === productId && a.size === size);
  }

  function getAlerts() {
    return [...alerts];
  }

  function subscribeAlert(productId, size, contact = "Instant Browser Alert") {
    const { PRODUCTS } = window.StyleRackCatalog;
    const p = PRODUCTS.find((x) => x.id === productId);
    if (!p) return false;
    const targetSize = size || p.restockSize || p.sizes[0] || "M";
    const existing = alerts.find((a) => a.productId === productId && a.size === targetSize);
    if (existing) {
      window.StyleRackUI?.showToast(`Already watching ${p.name} (${targetSize})`);
      renderRestockDrawer();
      return false;
    }

    alerts.unshift({
      id: `${productId}_${targetSize}_${Date.now()}`,
      productId,
      size: targetSize,
      contact: contact.trim() || "Instant Browser Alert",
      status: "watching",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    });
    saveState();
    updateBadge();
    renderRestockDrawer();
    window.StyleRackUI?.showToast(`🔔 Restock Alert set for ${p.brand} ${p.name} (Size ${targetSize})`);
    return true;
  }

  function removeAlert(alertId) {
    alerts = alerts.filter((a) => a.id !== alertId);
    saveState();
    updateBadge();
    renderRestockDrawer();
  }

  function simulateRestock(alertId) {
    const { PRODUCTS } = window.StyleRackCatalog;
    const item = alerts.find((a) => a.id === alertId);
    if (!item) return;
    item.status = "restocked";
    saveState();
    updateBadge();
    renderRestockDrawer();
    const p = PRODUCTS.find((x) => x.id === item.productId);
    window.StyleRackUI?.showToast(
      `🔔 RESTOCKED: ${p ? `${p.brand} ${p.name}` : "Item"} (Size ${item.size}) is back in stock!`
    );
  }

  function simulateAllRestocks() {
    if (!alerts.length) {
      window.StyleRackUI?.showToast("Add a Restock Alert first using Notify Me!");
      return;
    }
    alerts.forEach((a) => {
      a.status = "restocked";
    });
    saveState();
    updateBadge();
    renderRestockDrawer();
    window.StyleRackUI?.showToast(`🔔 All ${alerts.length} watched items are now BACK IN STOCK!`);
  }

  function renderRestockDrawer() {
    const container = document.getElementById("restockItemsContainer");
    if (!container) return;
    const { PRODUCTS } = window.StyleRackCatalog;

    const restockCandidates = PRODUCTS.filter((p) => p.restockSize).slice(0, 4);

    let html = "";
    if (alerts.length === 0) {
      html += `
        <div class="restock-empty-banner">
          <strong>No active Restock Alerts yet</strong>
          <p>Click <em>Notify Me</em> on any selling-fast size or subscribe below to get instant restock alerts.</p>
        </div>
      `;
    } else {
      html += `
        <div class="restock-top-actions">
          <span><strong>${alerts.length}</strong> watched item(s)</span>
          <button type="button" class="btn btn-blue btn-xs" id="simulateAllRestocksBtn">Simulate Restock Notification</button>
        </div>
      `;
      html += alerts
        .map((al) => {
          const p = PRODUCTS.find((x) => x.id === al.productId);
          if (!p) return "";
          const isBack = al.status === "restocked";
          return `
            <div class="cart-item restock-card${isBack ? " restocked" : ""}">
              <img src="${p.image}" alt="${p.name}" />
              <div class="cart-item-info">
                <div class="restock-status-pill ${isBack ? "back" : "wait"}">
                  ${isBack ? "✓ BACK IN STOCK NOW" : "⏳ Watching Restock"}
                </div>
                <div class="cart-item-title">${p.brand} · ${p.name}</div>
                <div class="cart-item-meta">Size: <strong>${al.size}</strong> · ${al.contact}</div>
                <div class="cart-item-price">₹${p.price.toLocaleString("en-IN")}</div>
                <div class="restock-btn-row">
                  ${
                    isBack
                      ? `<button type="button" class="btn btn-amber btn-xs" data-restock-add="${p.id}" data-restock-size="${al.size}">ADD TO CART</button>`
                      : `<button type="button" class="btn btn-blue btn-xs" data-restock-sim="${al.id}">Notify Now</button>`
                  }
                  <button type="button" class="btn btn-outline btn-xs" data-restock-del="${al.id}">Remove</button>
                </div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    html += `
      <div class="restock-watch-section">
        <h4>Selling Fast · Quick Restock Alerts</h4>
        ${restockCandidates
          .map((p) => {
            const watched = hasAlert(p.id, p.restockSize);
            return `
              <div class="restock-quick-row">
                <img src="${p.image}" alt="${p.name}" />
                <div style="flex:1;min-width:0;">
                  <div style="font-size:0.78rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.brand} · ${p.name}</div>
                  <div style="font-size:0.72rem;color:var(--text-muted);">Restocking Size: <strong>${p.restockSize}</strong> · ₹${p.price.toLocaleString("en-IN")}</div>
                </div>
                <button type="button" class="btn btn-xs ${watched ? "btn-outline" : "btn-orange"}" data-quick-sub="${p.id}" data-quick-size="${p.restockSize}">
                  ${watched ? "Watching ✓" : "Notify Me"}
                </button>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    container.innerHTML = html;

    container.querySelector("#simulateAllRestocksBtn")?.addEventListener("click", simulateAllRestocks);
    container.querySelectorAll("[data-restock-sim]").forEach((btn) => {
      btn.addEventListener("click", () => simulateRestock(btn.dataset.restockSim));
    });
    container.querySelectorAll("[data-restock-del]").forEach((btn) => {
      btn.addEventListener("click", () => removeAlert(btn.dataset.restockDel));
    });
    container.querySelectorAll("[data-restock-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.StyleRackCart.addToCart(Number(btn.dataset.restockAdd), btn.dataset.restockSize);
      });
    });
    container.querySelectorAll("[data-quick-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        subscribeAlert(Number(btn.dataset.quickSub), btn.dataset.quickSize);
      });
    });
  }

  return {
    loadState,
    getSoldOutSize,
    hasAlert,
    getAlerts,
    subscribeAlert,
    removeAlert,
    simulateRestock,
    simulateAllRestocks,
    renderRestockDrawer
  };
})();
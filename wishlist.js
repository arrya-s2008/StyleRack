/* ==========================================================================
   StyleRack – Wishlist Manager (localStorage)
   ========================================================================== */

"use strict";

window.StyleRackWishlist = (() => {
  const WISHLIST_KEY = "stylerack_fk_wishlist_v1";
  let wishlist = [];

  function loadState() {
    try {
      const w = JSON.parse(localStorage.getItem(WISHLIST_KEY));
      if (Array.isArray(w)) wishlist = w;
    } catch {
      wishlist = [];
    }
  }

  function saveWishlist() {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore
    }
  }

  function isWishlisted(id) {
    return wishlist.includes(id);
  }

  function toggleWishlist(productId) {
    const { PRODUCTS } = window.StyleRackCatalog;
    const p = PRODUCTS.find((item) => item.id === productId);
    if (!p) return;

    if (wishlist.includes(productId)) {
      wishlist = wishlist.filter((id) => id !== productId);
      window.StyleRackUI?.showToast(`Removed "${p.name}" from Wishlist`);
    } else {
      wishlist.push(productId);
      window.StyleRackUI?.showToast(`Added "${p.name}" to Wishlist`);
    }

    saveWishlist();
    updateCounters();
    renderWishlistDrawer();
    window.StyleRackUI?.refreshAllViews();
  }

  function updateCounters() {
    const wBadge = document.getElementById("wishlistCountBadge");
    if (wBadge) wBadge.textContent = String(wishlist.length);
  }

  function renderWishlistDrawer() {
    const body = document.getElementById("wishlistItemsContainer");
    const countLabel = document.getElementById("wishlistDrawerCount");
    if (countLabel) countLabel.textContent = `(${wishlist.length})`;
    if (!body) return;

    const { PRODUCTS } = window.StyleRackCatalog;
    const items = PRODUCTS.filter((p) => wishlist.includes(p.id));
    body.innerHTML = "";

    if (items.length === 0) {
      body.innerHTML = `
        <div class="empty-state-box">
          <h3>Empty Wishlist</h3>
          <p style="font-size:0.84rem;color:var(--text-muted);margin-top:6px;">Tap the heart icon on any clothing item to save it here.</p>
        </div>
      `;
      return;
    }

    items.forEach((p) => {
      const card = document.createElement("article");
      card.className = "cart-item";
      card.innerHTML = `
        <img src="${p.image}" alt="${p.name}" onerror="this.src='assets/images/placeholder.svg'" />
        <div style="display:flex;flex-direction:column;gap:4px;">
          <small style="color:var(--text-muted);font-size:0.72rem;">${p.brand}</small>
          <strong style="font-size:0.88rem;">${p.name}</strong>
          <div style="font-size:0.88rem;font-weight:700;">₹${p.price.toLocaleString("en-IN")} <span style="text-decoration:line-through;color:var(--text-muted);font-weight:400;font-size:0.76rem;">₹${p.originalPrice.toLocaleString("en-IN")}</span></div>
          <div style="display:flex;gap:6px;margin-top:6px;"></div>
        </div>
      `;
      const actions = card.querySelector("div > div:last-child");
      const moveBtn = document.createElement("button");
      moveBtn.type = "button";
      moveBtn.className = "btn btn-primary btn-xs";
      moveBtn.textContent = "MOVE TO CART";
      moveBtn.addEventListener("click", () => {
        window.StyleRackCart.addToCart(p.id);
        toggleWishlist(p.id);
      });

      const remBtn = document.createElement("button");
      remBtn.type = "button";
      remBtn.className = "btn btn-outline btn-xs";
      remBtn.textContent = "Remove";
      remBtn.addEventListener("click", () => toggleWishlist(p.id));

      actions.appendChild(moveBtn);
      actions.appendChild(remBtn);
      body.appendChild(card);
    });
  }

  return {
    loadState,
    isWishlisted,
    toggleWishlist,
    updateCounters,
    renderWishlistDrawer
  };
})();
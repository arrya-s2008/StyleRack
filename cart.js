/* ==========================================================================
   StyleRack – Flipkart-Style Shopping Cart (Arrays, DOM & localStorage)
   ========================================================================== */

"use strict";

window.StyleRackCart = (() => {
  const CART_KEY = "stylerack_fk_cart_v1";
  const FREE_DELIVERY_THRESHOLD = 999;
  const DELIVERY_CHARGE = 40;
  const COUPONS = { STYLE10: 0.1 };

  let cart = [];
  let appliedCoupon = null;

  function formatINR(num) {
    return `₹${Math.round(num).toLocaleString("en-IN")}`;
  }

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY));
      if (Array.isArray(parsed)) {
        cart = parsed.filter((i) => i && typeof i.id === "number" && Number(i.qty) >= 1);
      }
    } catch {
      cart = [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore
    }
  }

  function addToCart(productId, selectedSize, selectedColor) {
    const { PRODUCTS } = window.StyleRackCatalog;
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    const size = selectedSize || product.sizes[0] || "M";
    const color = selectedColor || product.colors[0]?.name || "Classic";

    const existing = cart.find(
      (item) => item.id === productId && item.size === size && item.color === color
    );

    if (existing) {
      cart = cart.map((item) =>
        item.id === productId && item.size === size && item.color === color
          ? { ...item, qty: Math.min(10, item.qty + 1) }
          : item
      );
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        brand: product.brand,
        price: product.price,
        originalPrice: product.originalPrice,
        qty: 1,
        size,
        color,
        image: product.image
      });
    }

    saveCart();
    renderCart();
    animateBadge();
    window.StyleRackUI?.showToast(`Added "${product.name}" (${size}) to Cart`);
  }

  function removeFromCart(productId, size, color) {
    cart = cart.filter(
      (item) => !(item.id === productId && item.size === size && item.color === color)
    );
    saveCart();
    renderCart();
  }

  function updateQty(productId, size, color, delta) {
    const target = cart.find(
      (item) => item.id === productId && item.size === size && item.color === color
    );
    if (!target) return;

    const nextQty = target.qty + delta;
    if (nextQty <= 0) {
      removeFromCart(productId, size, color);
      return;
    }

    cart = cart.map((item) =>
      item.id === productId && item.size === size && item.color === color
        ? { ...item, qty: Math.min(10, nextQty) }
        : item
    );
    saveCart();
    renderCart();
  }

  function applyCoupon(raw) {
    const code = raw.trim().toUpperCase();
    const feedback = document.getElementById("cartCouponFeedback");
    if (COUPONS[code]) {
      appliedCoupon = code;
      if (feedback) {
        feedback.textContent = `Applied ${code} — 10% extra discount!`;
        feedback.style.color = "var(--success)";
      }
      window.StyleRackUI?.showToast(`Coupon ${code} applied!`);
    } else {
      appliedCoupon = null;
      if (feedback) {
        feedback.textContent = "Try coupon code STYLE10 for 10% off.";
        feedback.style.color = "var(--danger)";
      }
    }
    renderCart();
  }

  function calculateTotals() {
    const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const mrpTotal = cart.reduce((sum, item) => sum + item.originalPrice * item.qty, 0);
    const catalogDiscount = Math.max(0, mrpTotal - subtotal);
    const couponDiscount = appliedCoupon ? Math.round(subtotal * COUPONS[appliedCoupon]) : 0;
    const afterDiscount = Math.max(0, subtotal - couponDiscount);
    const delivery = subtotal === 0 || afterDiscount >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;
    const total = afterDiscount + delivery;

    return {
      itemCount,
      mrpTotal,
      subtotal,
      catalogDiscount,
      couponDiscount,
      totalSavings: catalogDiscount + couponDiscount,
      delivery,
      total
    };
  }

  function animateBadge() {
    const badge = document.getElementById("cartCountBadge");
    if (!badge) return;
    badge.classList.remove("bump");
    void badge.offsetWidth;
    badge.classList.add("bump");
  }

  function renderCart() {
    const totals = calculateTotals();
    const badge = document.getElementById("cartCountBadge");
    const drawerCount = document.getElementById("cartDrawerCount");
    const itemsContainer = document.getElementById("cartItemsContainer");
    const summaryFooter = document.getElementById("cartSummaryFooter");
    const shipMsg = document.getElementById("cartShippingMsg");
    const shipFill = document.getElementById("cartShippingFill");

    if (badge) badge.textContent = String(totals.itemCount);
    if (drawerCount) drawerCount.textContent = `(${totals.itemCount})`;

    const pct = Math.min(100, Math.round((totals.subtotal / FREE_DELIVERY_THRESHOLD) * 100));
    if (shipFill) {
      shipFill.style.width = `${pct}%`;
      shipFill.classList.toggle("unlocked", totals.subtotal >= FREE_DELIVERY_THRESHOLD);
    }
    if (shipMsg) {
      shipMsg.innerHTML =
        totals.subtotal >= FREE_DELIVERY_THRESHOLD
          ? `<strong>FREE Delivery</strong> unlocked on your order!`
          : `Add <strong>${formatINR(FREE_DELIVERY_THRESHOLD - totals.subtotal)}</strong> more for <strong>FREE Delivery</strong>`;
    }

    if (!itemsContainer) return;
    itemsContainer.innerHTML = "";

    if (cart.length === 0) {
      if (summaryFooter) summaryFooter.hidden = true;
      itemsContainer.innerHTML = `
        <div class="empty-state-box">
          <h3>Your cart is empty!</h3>
          <p style="font-size:0.84rem;color:var(--text-muted);margin:6px 0 14px;">Add Women, Men, or Kids clothing items to see your Flipkart-style price breakdown.</p>
          <button type="button" class="btn btn-dark btn-sm" id="emptyCartShopBtn">Shop Now</button>
        </div>
      `;
      document.getElementById("emptyCartShopBtn")?.addEventListener("click", () => {
        window.StyleRackUI?.closeAllDrawers();
      });
      return;
    }

    if (summaryFooter) summaryFooter.hidden = false;

    cart.forEach((item) => {
      const row = document.createElement("article");
      row.className = "cart-item";
      row.innerHTML = `
        <img src="${item.image}" alt="${item.name}" onerror="this.src='assets/images/placeholder.svg'" />
        <div style="display:flex;flex-direction:column;gap:4px;">
          <small style="color:var(--text-muted);font-size:0.72rem;">${item.brand}</small>
          <strong style="font-size:0.88rem;line-height:1.25;">${item.name}</strong>
          <small style="color:var(--text-secondary);font-size:0.74rem;">Size: ${item.size} · Colour: ${item.color}</small>
          <div style="display:flex;align-items:baseline;gap:6px;margin-top:2px;">
            <strong style="font-size:0.94rem;">${formatINR(item.price * item.qty)}</strong>
            <span style="text-decoration:line-through;color:var(--text-muted);font-size:0.76rem;">${formatINR(item.originalPrice * item.qty)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;">
            <div class="qty-stepper">
              <button type="button" data-dec aria-label="Decrease quantity">&minus;</button>
              <span>${item.qty}</span>
              <button type="button" data-inc aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="btn btn-xs btn-outline" data-rem>REMOVE</button>
          </div>
        </div>
      `;

      row.querySelector("[data-dec]").addEventListener("click", () => updateQty(item.id, item.size, item.color, -1));
      row.querySelector("[data-inc]").addEventListener("click", () => updateQty(item.id, item.size, item.color, 1));
      row.querySelector("[data-rem]").addEventListener("click", () => removeFromCart(item.id, item.size, item.color));
      itemsContainer.appendChild(row);
    });

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setTxt("cartPriceLabel", `Price (${totals.itemCount} item${totals.itemCount === 1 ? "" : "s"})`);
    setTxt("cartMrpVal", formatINR(totals.mrpTotal));
    setTxt("cartSavingsVal", `-${formatINR(totals.catalogDiscount)}`);
    setTxt("cartCouponVal", `-${formatINR(totals.couponDiscount)}`);
    setTxt("cartDeliveryVal", totals.delivery === 0 ? "FREE" : formatINR(totals.delivery));
    setTxt("cartGrandTotalVal", formatINR(totals.total));
    setTxt("cartTotalSaveBanner", `You will save ${formatINR(totals.totalSavings)} on this order`);

    const couponRow = document.getElementById("cartCouponRow");
    if (couponRow) couponRow.hidden = totals.couponDiscount === 0;
  }

  function clearCart() {
    cart = [];
    appliedCoupon = null;
    saveCart();
    renderCart();
  }

  function placeOrder() {
    if (cart.length === 0) return;
    const totals = calculateTotals();
    clearCart();
    window.StyleRackUI?.closeAllDrawers();
    window.StyleRackUI?.showToast(`Order Confirmed! Total Paid: ${formatINR(totals.total)}`);
  }

  return {
    loadCart,
    addToCart,
    removeFromCart,
    updateQty,
    applyCoupon,
    calculateTotals,
    renderCart,
    clearCart,
    placeOrder
  };
})();
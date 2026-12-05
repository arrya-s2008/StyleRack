/* ==========================================================================
   StyleRack – Flipkart-Exact Clothing Storefront App
   Constant dress photos (no hover swap), section-accurate visuals,
   100+ items per section (Women, Men, Kids), smart search & 3D Dress Model.
   ========================================================================== */

"use strict";

window.StyleRackUI = (() => {
  const THEME_KEY = "stylerack_fk_theme_v1";
  const PAGE_SIZE = 50;
  let currentPage = 1;
  let carouselIdx = 0;
  let toastTimer = null;

  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
  }

  /* ------------------------------------------------------------------------
     Semantic <figure> + <figcaption> Card (Constant Dress Photo + 3D View)
     ------------------------------------------------------------------------ */
  function buildProductFigure(product) {
    const wishlisted = window.StyleRackWishlist.isWishlisted(product.id);

    const figure = document.createElement("figure");
    figure.className = "product-card";

    const media = document.createElement("div");
    media.className = "product-media";
    media.addEventListener("click", (e) => {
      if (!e.target.closest("button")) openProductModal(product.id, false);
    });

    const img1 = document.createElement("img");
    img1.className = "product-img-primary";
    img1.src = product.image;
    img1.alt = product.alt;
    img1.loading = "lazy";
    img1.addEventListener("error", () => {
      img1.src = "assets/images/placeholder.svg";
    });

    const view3dCardBtn = document.createElement("button");
    view3dCardBtn.type = "button";
    view3dCardBtn.className = "card-3d-btn";
    view3dCardBtn.textContent = "3D View";
    view3dCardBtn.title = "View this dress on 3D model";
    view3dCardBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openProductModal(product.id, true);
    });

    if (product.isNew) {
      const b = document.createElement("span");
      b.className = "card-badge-new";
      b.textContent = "NEW";
      media.appendChild(b);
    }

    const wishBtn = document.createElement("button");
    wishBtn.type = "button";
    wishBtn.className = `wishlist-heart-btn${wishlisted ? " wishlisted" : ""}`;
    wishBtn.setAttribute("aria-label", wishlisted ? "Remove from wishlist" : "Save to wishlist");
    wishBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none"><path d="M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6.2 5.4 5.4 0 0 1 21.3 12c-2.3 4.4-9.3 9-9.3 9z" stroke="currentColor" stroke-width="1.8"/></svg>`;
    wishBtn.addEventListener("click", () => window.StyleRackWishlist.toggleWishlist(product.id));

    media.appendChild(img1);
    const hoverSizes = document.createElement("div");
    hoverSizes.className = "card-hover-sizes";
    hoverSizes.textContent = `Sizes: ${product.sizes.join(" · ")}`;
    media.appendChild(hoverSizes);
    media.appendChild(view3dCardBtn);
    media.appendChild(wishBtn);

    const caption = document.createElement("figcaption");
    caption.className = "product-caption";

    caption.innerHTML = `
      <div class="cap-brand"><strong style="color:var(--fk-blue)">${product.brand}</strong> · ${product.gender} · ${product.category}</div>
      <h3 class="cap-title">${product.name}</h3>
      <div class="cap-rating-row">
        <span class="fk-rating-pill">${product.rating.toFixed(1)} &#9733;</span>
        <span class="cap-reviews">(${product.reviews.toLocaleString("en-IN")})</span>
      </div>
      <div class="cap-price-row">
        <span class="cap-price">₹${product.price.toLocaleString("en-IN")}</span>
        <span class="cap-mrp">₹${product.originalPrice.toLocaleString("en-IN")}</span>
        <span class="cap-discount">${product.discountPercent}% off</span>
      </div>
      <div class="cap-meta">
        <span>Sizes: ${product.sizes.join(", ")}</span>
        <div class="cap-swatches">
          ${product.colors.map((c) => `<span class="cap-swatch" style="background:${c.hex}" title="${c.name}"></span>`).join("")}
        </div>
      </div>
    `;

    const soldOutSize = window.StyleRackRestock?.getSoldOutSize(product);
    if (soldOutSize) {
      const restockStrip = document.createElement("button");
      restockStrip.type = "button";
      restockStrip.className = "card-restock-strip";
      const watching = window.StyleRackRestock.hasAlert(product.id, soldOutSize);
      restockStrip.textContent = watching
        ? `✓ Watching Size ${soldOutSize} Restock`
        : `🔔 Size ${soldOutSize} Out · Notify Restock`;
      restockStrip.addEventListener("click", (e) => {
        e.stopPropagation();
        window.StyleRackRestock.subscribeAlert(product.id, soldOutSize);
        restockStrip.textContent = `✓ Watching Size ${soldOutSize} Restock`;
      });
      caption.appendChild(restockStrip);
    }

    caption.querySelector(".cap-title").addEventListener("click", () => openProductModal(product.id, false));

    const btnRow = document.createElement("div");
    btnRow.className = "cap-btn-row";

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-amber btn-sm";
    addBtn.textContent = "ADD TO CART";
    addBtn.addEventListener("click", () => window.StyleRackCart.addToCart(product.id));

    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.className = "btn btn-outline btn-sm";
    viewBtn.textContent = "View";
    viewBtn.addEventListener("click", () => openProductModal(product.id, false));

    btnRow.appendChild(addBtn);
    btnRow.appendChild(viewBtn);
    caption.appendChild(btnRow);

    figure.appendChild(media);
    figure.appendChild(caption);
    return figure;
  }

  /* ------------------------------------------------------------------------
     Pick Visually Diverse Items for Home Shelves (Never Repeat Same Photo!)
     ------------------------------------------------------------------------ */
  function pickDiverse(list, limit) {
    const picked = [];
    const seenImgs = new Set();
    for (const item of list) {
      if (!seenImgs.has(item.image)) {
        picked.push(item);
        seenImgs.add(item.image);
      }
      if (picked.length >= limit) break;
    }
    if (picked.length < limit) {
      for (const item of list) {
        if (!picked.includes(item)) picked.push(item);
        if (picked.length >= limit) break;
      }
    }
    return picked;
  }

  function renderHomeShelves() {
    const { PRODUCTS } = window.StyleRackCatalog;
    const fill = (id, list) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = "";
      list.forEach((p) => el.appendChild(buildProductFigure(p)));
    };

    const allDresses = PRODUCTS.filter((p) => p.isDress);
    const allWomen = PRODUCTS.filter((p) => p.gender === "Women");
    const allMen = PRODUCTS.filter((p) => p.gender === "Men");
    const allKids = PRODUCTS.filter((p) => p.gender === "Kids");
    const allEthnic = PRODUCTS.filter((p) => p.category === "Ethnic Wear" || p.category === "Sarees" || p.category === "Kurtis");
    const allKidsDresses = PRODUCTS.filter(
      (p) => p.gender === "Kids" && (p.category === "Ethnic Wear" || p.category === "Girls Clothing" || p.category === "Party Wear") && p.isDress
    );
    const allSchoolUniforms = PRODUCTS.filter((p) => p.category === "School Uniform");

    const balancedEthnic = [
      ...pickDiverse(allEthnic.filter((p) => p.gender === "Women"), 4),
      ...pickDiverse(allEthnic.filter((p) => p.gender === "Kids"), 2),
      ...pickDiverse(allEthnic.filter((p) => p.gender === "Men"), 2)
    ];
    const balancedKidsDresses = [
      ...pickDiverse(allKidsDresses.filter((p) => p.category === "Ethnic Wear"), 4),
      ...pickDiverse(allKidsDresses.filter((p) => p.category !== "Ethnic Wear"), 4)
    ];

    // Set exact live counts on headings & View All buttons
    const setTxt = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    setTxt("homeDressesHeading", `Dresses Collection (${allDresses.length} Styles)`);
    setTxt("homeViewAllDressesBtn", `VIEW ALL (${allDresses.length})`);
    setTxt("homeWomenHeading", `Women's Clothing (${allWomen.length})`);
    setTxt("homeViewAllWomenBtn", `VIEW ALL (${allWomen.length})`);
    setTxt("homeMenHeading", `Men's Clothing (${allMen.length})`);
    setTxt("homeViewAllMenBtn", `VIEW ALL (${allMen.length})`);
    setTxt("homeKidsHeading", `Kids' Clothing & Child Dresses (${allKids.length})`);
    setTxt("homeViewAllKidsBtn", `VIEW ALL (${allKids.length})`);
    setTxt("homeEthnicHeading", `Ethnic & Traditional Wear (${allEthnic.length})`);
    setTxt("homeViewAllEthnicBtn", `VIEW ALL (${allEthnic.length})`);
    setTxt("homeKidsEthnicHeading", `Child Ethnic Wear & Kids Dresses (${allKidsDresses.length})`);
    setTxt("homeViewAllKidsEthnicBtn", `VIEW ALL (${allKidsDresses.length})`);
    setTxt("homeSchoolHeading", `School Uniforms (${allSchoolUniforms.length} Items)`);
    setTxt("homeViewAllSchoolBtn", `VIEW ALL (${allSchoolUniforms.length})`);

    fill("homeDealsGrid", pickDiverse(PRODUCTS.filter((p) => p.isDeal), 8));
    fill("homeDressesGrid", pickDiverse(allDresses, 16));
    fill("homeWomenGrid", pickDiverse(allWomen, 8));
    fill("homeMenGrid", pickDiverse(allMen, 8));
    fill("homeKidsGrid", pickDiverse(allKids, 8));
    fill("homeEthnicGrid", balancedEthnic);
    fill("homeKidsEthnicGrid", balancedKidsDresses);
    fill("homeSchoolGrid", pickDiverse(allSchoolUniforms, 8));
  }

  /* ------------------------------------------------------------------------
     View Switching & Flipkart Sidebar Catalog
     ------------------------------------------------------------------------ */
  function showPage(pageName) {
    document.querySelectorAll(".page-view").forEach((v) => {
      v.hidden = v.dataset.page !== pageName;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function buildFilterSidebar() {
    const { PRODUCTS, COLOR_OPTIONS } = window.StyleRackCatalog;
    const unique = (arr) => [...new Set(arr)].sort();

    const makeChecks = (id, items, key) => {
      const wrap = document.getElementById(id);
      if (!wrap) return;
      wrap.innerHTML = "";
      items.forEach((val) => {
        const label = document.createElement("label");
        label.className = "fk-check";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.value = val;
        cb.dataset.filterKey = key;
        cb.addEventListener("change", () => {
          const arr = window.StyleRackFilters.state[key];
          if (cb.checked) {
            if (!arr.includes(val)) arr.push(val);
          } else {
            window.StyleRackFilters.state[key] = arr.filter((x) => x !== val);
          }
          currentPage = 1;
          renderCatalog();
        });
        label.appendChild(cb);
        label.appendChild(document.createTextNode(val));
        wrap.appendChild(label);
      });
    };

    makeChecks("filterGenderGroup", ["Women", "Men", "Kids"], "genders");
    makeChecks("filterCategoryGroup", unique(PRODUCTS.map((p) => p.category)), "categories");
    makeChecks("filterBrandGroup", unique(PRODUCTS.map((p) => p.brand)), "brands");
    makeChecks("filterSizeGroup", ["XS", "S", "M", "L", "XL", "2XL", "Free Size", "2-4Y", "4-6Y", "6-8Y", "8-10Y", "10-12Y"], "sizes");

    const colorWrap = document.getElementById("filterColorGroup");
    if (colorWrap) {
      colorWrap.innerHTML = "";
      COLOR_OPTIONS.forEach((c) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "color-chip";
        btn.dataset.colorFilter = c.name;
        btn.innerHTML = `<span class="cap-swatch" style="background:${c.hex}"></span>${c.name}`;
        btn.addEventListener("click", () => {
          const arr = window.StyleRackFilters.state.colors;
          if (arr.includes(c.name)) {
            window.StyleRackFilters.state.colors = arr.filter((x) => x !== c.name);
          } else {
            arr.push(c.name);
          }
          currentPage = 1;
          syncSidebarInputs();
          renderCatalog();
        });
        colorWrap.appendChild(btn);
      });
    }
  }

  function syncSidebarInputs() {
    const st = window.StyleRackFilters.state;
    document.querySelectorAll("[data-filter-key]").forEach((cb) => {
      cb.checked = st[cb.dataset.filterKey].includes(cb.value);
    });
    document.querySelectorAll("[data-color-filter]").forEach((btn) => {
      btn.classList.toggle("active", st.colors.includes(btn.dataset.colorFilter));
    });
    document.querySelectorAll('input[name="pricePreset"]').forEach((r) => {
      r.checked = r.value === st.pricePreset;
    });
    document.querySelectorAll("[data-sort]").forEach((t) => {
      t.classList.toggle("active", t.dataset.sort === st.sortBy);
    });
  }

  function renderCatalog(titleOverride) {
    const grid = document.getElementById("catalogProductGrid");
    const countEl = document.getElementById("liveProductCount");
    const tagsBar = document.getElementById("activeFilterTagsBar");
    const emptyEl = document.getElementById("catalogEmptyState");
    const heading = document.getElementById("catalogHeading");
    const crumb = document.getElementById("catalogSectionTitle");
    if (!grid) return;

    const st = window.StyleRackFilters.state;
    const autoTitle =
      titleOverride ||
      (st.searchQuery
        ? `Search Results for "${st.searchQuery}"`
        : st.onlyDresses
        ? "All Dresses Collection (Women & Kids)"
        : st.categories.length === 1
        ? st.categories[0]
        : st.genders.length === 1
        ? `${st.genders[0]}'s Clothing`
        : st.pricePreset === "under-500"
        ? "Clothing Under ₹499"
        : st.pricePreset === "under-1000"
        ? "Clothing Under ₹999"
        : "All Clothing");

    if (heading) heading.textContent = autoTitle;
    if (crumb) crumb.textContent = autoTitle;

    const results = window.StyleRackFilters.getFilteredProducts();
    const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const pagedResults = results.slice(startIdx, startIdx + PAGE_SIZE);

    if (countEl) {
      countEl.textContent =
        results.length === 0
          ? "(0 products)"
          : `(Showing ${startIdx + 1} – ${Math.min(startIdx + PAGE_SIZE, results.length)} of ${results.length} products)`;
    }

    if (tagsBar) {
      tagsBar.innerHTML = "";
      window.StyleRackFilters.getActiveTags().forEach((tag) => {
        const span = document.createElement("span");
        span.className = "active-tag";
        span.innerHTML = `${tag.label} <button type="button" aria-label="Remove">&times;</button>`;
        span.querySelector("button").addEventListener("click", () => {
          window.StyleRackFilters.clearTag(tag.key, tag.val);
          currentPage = 1;
          syncSidebarInputs();
          renderCatalog();
        });
        tagsBar.appendChild(span);
      });
    }

    const pagWrap = document.getElementById("catalogPagination");
    grid.innerHTML = "";
    if (results.length === 0) {
      if (emptyEl) emptyEl.hidden = false;
      if (pagWrap) pagWrap.innerHTML = "";
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    pagedResults.forEach((p) => grid.appendChild(buildProductFigure(p)));

    if (pagWrap) {
      pagWrap.innerHTML = `<span>Page ${currentPage} of ${totalPages}</span><div class="fk-page-btns"></div>`;
      const btnsEl = pagWrap.querySelector(".fk-page-btns");
      if (currentPage > 1) {
        const prev = document.createElement("button");
        prev.type = "button";
        prev.className = "fk-page-btn";
        prev.textContent = "PREVIOUS";
        prev.addEventListener("click", () => {
          currentPage -= 1;
          renderCatalog();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
        btnsEl.appendChild(prev);
      }
      for (let pNum = 1; pNum <= totalPages; pNum++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `fk-page-btn${pNum === currentPage ? " active" : ""}`;
        b.textContent = String(pNum);
        b.addEventListener("click", () => {
          currentPage = pNum;
          renderCatalog();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
        btnsEl.appendChild(b);
      }
      if (currentPage < totalPages) {
        const next = document.createElement("button");
        next.type = "button";
        next.className = "fk-page-btn";
        next.textContent = "NEXT";
        next.addEventListener("click", () => {
          currentPage += 1;
          renderCatalog();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
        btnsEl.appendChild(next);
      }
    }
  }

  function refreshAllViews() {
    renderHomeShelves();
    renderCatalog();
  }

  /* ------------------------------------------------------------------------
     Product Detail Modal (Constant Photo + 3D Model Wearing This Dress)
     ------------------------------------------------------------------------ */
  function openProductModal(productId, startOn3D = false) {
    const { PRODUCTS } = window.StyleRackCatalog;
    const p = PRODUCTS.find((item) => item.id === productId);
    if (!p) return;

    const modal = document.getElementById("productDetailModal");
    const body = document.getElementById("productDetailBody");
    if (!modal || !body) return;

    let selectedSize = p.sizes[0] || "M";
    let selectedColor = p.colors[0]?.name || "Classic";

    body.innerHTML = `
      <div class="pdp-grid">
        <div>
          <div class="pdp-view-tabs">
            <button type="button" class="btn btn-sm ${startOn3D ? "btn-outline" : "btn-blue"}" id="pdpTabPhotos">Dress Photo</button>
            <button type="button" class="btn btn-sm ${startOn3D ? "btn-blue" : "btn-outline"}" id="pdpTab3D">Realistic 3D</button>
            <button type="button" class="btn btn-sm btn-outline" id="pdpTabFabric">Fabric Reality</button>
          </div>

          <div id="pdpPhotoPane" ${startOn3D ? "hidden" : ""}>
            <img id="pdpMainImg" class="pdp-main-img" src="${p.image}" alt="${p.alt}" />
          </div>

          <div id="pdp3dPane" ${startOn3D ? "" : "hidden"}></div>

          <div id="pdpFabricPane" hidden></div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;">
            <button type="button" class="btn btn-amber" id="pdpAddBtn">ADD TO CART</button>
            <button type="button" class="btn btn-orange" id="pdpBuyBtn">BUY NOW</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;">
          <small style="color:var(--text-muted);font-weight:700;">${p.brand} · ${p.gender} · ${p.category}</small>
          <h2 style="font-size:1.35rem;">${p.name}</h2>
          <div class="cap-rating-row">
            <span class="fk-rating-pill">${p.rating.toFixed(1)} &#9733;</span>
            <span class="cap-reviews">${p.reviews.toLocaleString("en-IN")} Ratings &amp; Reviews</span>
          </div>

          <div class="cap-price-row">
            <span style="font-size:1.55rem;font-weight:700;">₹${p.price.toLocaleString("en-IN")}</span>
            <span class="cap-mrp">₹${p.originalPrice.toLocaleString("en-IN")}</span>
            <span class="cap-discount">${p.discountPercent}% off</span>
          </div>

          <div>
            <strong style="font-size:0.82rem;">Colour (updates 3D Model):</strong>
            <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;">
              ${p.colors.map((c, i) => `<button type="button" class="color-chip${i === 0 ? " active" : ""}" data-pdp-color="${c.name}"><span class="cap-swatch" style="background:${c.hex}"></span>${c.name}</button>`).join("")}
            </div>
          </div>

          <div>
            <strong style="font-size:0.82rem;">Size:</strong>
            <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;">
              ${p.sizes
                .map((s, i) => {
                  const soldOut = window.StyleRackRestock?.getSoldOutSize(p) === s;
                  return `<button type="button" class="btn btn-xs ${i === 0 ? "btn-blue" : "btn-outline"}${soldOut ? " size-restocking" : ""}" data-pdp-size="${s}">${s}${soldOut ? " (Out)" : ""}</button>`;
                })
                .join("")}
            </div>
          </div>

          <div class="pdp-restock-box">
            <div style="font-size:0.78rem;font-weight:700;color:var(--fk-blue);">
              🔔 ${
                window.StyleRackRestock?.getSoldOutSize(p)
                  ? `Size ${window.StyleRackRestock.getSoldOutSize(p)} is restocking soon!`
                  : "Get instant restock & price-drop alert for your size:"
              }
            </div>
            <div style="display:flex;gap:6px;margin-top:6px;">
              <input type="text" id="pdpRestockContact" placeholder="Email or instant alert" style="flex:1;padding:6px 8px;border:1px solid var(--border-color);border-radius:3px;font-size:0.78rem;background:var(--bg-surface);" />
              <button type="button" class="btn btn-orange btn-xs" id="pdpRestockNotifyBtn">Notify Me</button>
            </div>
          </div>

          <div style="border-top:1px solid var(--border-color);padding-top:10px;font-size:0.84rem;display:flex;flex-direction:column;gap:5px;">
            <div><strong>Fabric:</strong> ${p.fabric}</div>
            <div><strong>Wash Care:</strong> ${p.care}</div>
            <div><strong>Delivery:</strong> ${p.deliveryEstimate}</div>
            <div><strong>Return Policy:</strong> ${p.returnPolicy}</div>
          </div>
        </div>
      </div>
    `;

    const photoPane = document.getElementById("pdpPhotoPane");
    const pane3d = document.getElementById("pdp3dPane");
    const paneFabric = document.getElementById("pdpFabricPane");
    const tabPhotos = document.getElementById("pdpTabPhotos");
    const tab3d = document.getElementById("pdpTab3D");
    const tabFabric = document.getElementById("pdpTabFabric");
    const model3dController = window.StyleRack3D?.renderWidget(pane3d, p, p.colors[0]);
    const fabricController = window.StyleRackFabric?.renderWidget(paneFabric, p, p.colors[0]);

    const switchView = (mode) => {
      photoPane.hidden = mode !== "photo";
      pane3d.hidden = mode !== "3d";
      paneFabric.hidden = mode !== "fabric";
      tabPhotos.classList.toggle("btn-blue", mode === "photo");
      tabPhotos.classList.toggle("btn-outline", mode !== "photo");
      tab3d.classList.toggle("btn-blue", mode === "3d");
      tab3d.classList.toggle("btn-outline", mode !== "3d");
      tabFabric.classList.toggle("btn-blue", mode === "fabric");
      tabFabric.classList.toggle("btn-outline", mode !== "fabric");
    };
    tabPhotos.addEventListener("click", () => switchView("photo"));
    tab3d.addEventListener("click", () => switchView("3d"));
    tabFabric.addEventListener("click", () => switchView("fabric"));

    body.querySelectorAll("[data-pdp-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedColor = btn.dataset.pdpColor;
        body.querySelectorAll("[data-pdp-color]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const cObj = p.colors.find((c) => c.name === selectedColor);
        model3dController?.setColor(cObj);
        fabricController?.setColor(cObj);
      });
    });

    body.querySelectorAll("[data-pdp-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedSize = btn.dataset.pdpSize;
        body.querySelectorAll("[data-pdp-size]").forEach((b) => {
          b.classList.toggle("btn-blue", b === btn);
          b.classList.toggle("btn-outline", b !== btn);
        });
      });
    });

    document.getElementById("pdpRestockNotifyBtn")?.addEventListener("click", () => {
      const targetSize = window.StyleRackRestock?.getSoldOutSize(p) || selectedSize;
      const contact = document.getElementById("pdpRestockContact")?.value || "Instant Browser Alert";
      window.StyleRackRestock?.subscribeAlert(p.id, targetSize, contact);
    });

    document.getElementById("pdpAddBtn").addEventListener("click", () => {
      window.StyleRackCart.addToCart(p.id, selectedSize, selectedColor);
    });

    document.getElementById("pdpBuyBtn").addEventListener("click", () => {
      window.StyleRackCart.addToCart(p.id, selectedSize, selectedColor);
      modal.hidden = true;
      openDrawer("cartDrawer");
    });

    modal.hidden = false;
  }

  /* ------------------------------------------------------------------------
     Carousel, Timer, Drawers & Events
     ------------------------------------------------------------------------ */
  function initCarousel() {
    const track = document.getElementById("heroCarouselTrack");
    const dots = document.querySelectorAll("#heroCarouselDots button");
    if (!track || !dots.length) return;

    const go = (idx) => {
      carouselIdx = (idx + dots.length) % dots.length;
      track.style.transform = `translateX(-${carouselIdx * 100}%)`;
      dots.forEach((d, i) => d.classList.toggle("active", i === carouselIdx));
    };

    document.getElementById("heroPrevBtn")?.addEventListener("click", () => go(carouselIdx - 1));
    document.getElementById("heroNextBtn")?.addEventListener("click", () => go(carouselIdx + 1));
    dots.forEach((d) => d.addEventListener("click", () => go(Number(d.dataset.slide))));
    setInterval(() => go(carouselIdx + 1), 5000);
  }

  function initTimer() {
    let secs = 4 * 3600 + 29 * 60 + 59;
    const tick = () => {
      const h = String(Math.floor(secs / 3600)).padStart(2, "0");
      const m = String(Math.floor((secs % 3600) / 60)).padStart(2, "0");
      const s = String(secs % 60).padStart(2, "0");
      const el = document.getElementById("dealCountdownClock");
      if (el) el.textContent = `${h}h : ${m}m : ${s}s Left`;
      secs = secs > 0 ? secs - 1 : 4 * 3600 + 29 * 60;
    };
    tick();
    setInterval(tick, 1000);
  }

  function closeAllDrawers() {
    document.querySelectorAll(".side-drawer").forEach((d) => {
      d.classList.remove("open");
      d.setAttribute("aria-hidden", "true");
    });
    const backdrop = document.getElementById("drawerBackdrop");
    if (backdrop) backdrop.hidden = true;
    document.body.style.overflow = "";
  }

  function openDrawer(id) {
    closeAllDrawers();
    document.getElementById("drawerBackdrop").hidden = false;
    const drawer = document.getElementById(id);
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function bindEvents() {
    window.addEventListener("scroll", () => {
      document.getElementById("backToTopBtn")?.classList.toggle("visible", window.scrollY > 400);
    });
    document.getElementById("backToTopBtn")?.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Category Strip & Action Buttons
    document.querySelectorAll("[data-cat-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.catAction;
        document.querySelectorAll(".fk-cat-tile").forEach((t) => {
          t.classList.toggle("active", t.dataset.catAction === act);
        });

        if (act === "home") {
          showPage("home");
          return;
        }

        window.StyleRackFilters.resetAll();
        currentPage = 1;
        let customTitle = "";

        if (act === "dresses") {
          window.StyleRackFilters.state.onlyDresses = true;
          customTitle = "All Dresses Collection (Women & Kids)";
        } else if (act === "kids-dresses") {
          window.StyleRackFilters.state.genders = ["Kids"];
          window.StyleRackFilters.state.categories = ["Girls Clothing", "Party Wear", "Ethnic Wear"];
          customTitle = "Child Ethnic Wear & Kids Dresses";
        } else if (act.startsWith("gender:")) {
          window.StyleRackFilters.state.genders = [act.split(":")[1]];
        } else if (act.startsWith("category:")) {
          window.StyleRackFilters.state.categories = [act.split(":")[1]];
        } else if (act.startsWith("price:")) {
          window.StyleRackFilters.state.pricePreset = act.split(":")[1];
        } else if (act === "ethnic") {
          window.StyleRackFilters.state.categories = ["Sarees", "Kurtis", "Ethnic Wear"];
          customTitle = "Ethnic Wear (Women, Men & Kids)";
        } else if (act.startsWith("discount:")) {
          window.StyleRackFilters.state.minDiscount = Number(act.split(":")[1]);
          customTitle = "40%+ Off Fashion Deals";
        }

        syncSidebarInputs();
        renderCatalog(customTitle);
        showPage("catalog");
      });
    });

    document.querySelector('[data-nav="home"]')?.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelectorAll(".fk-cat-tile").forEach((t) => {
        t.classList.toggle("active", t.dataset.catAction === "home");
      });
      showPage("home");
    });

    // Accurate Search + Live Suggestions Dropdown
    const searchInput = document.getElementById("globalSearchInput");
    const suggBox = document.getElementById("searchSuggestionsBox");

    const renderSuggestions = () => {
      if (!suggBox || !searchInput) return;
      const matches = window.StyleRackFilters.getSearchSuggestions(searchInput.value);
      if (!searchInput.value.trim() || matches.length === 0) {
        suggBox.hidden = true;
        return;
      }
      suggBox.innerHTML = matches
        .map(
          (m) =>
            `<button type="button" class="fk-sugg-item" data-sugg-id="${m.id}">
              <span><strong>${m.name}</strong> <small style="color:var(--text-muted)">(${m.gender} · ${m.category})</small></span>
              <strong>₹${m.price.toLocaleString("en-IN")}</strong>
            </button>`
        )
        .join("");
      suggBox.hidden = false;

      suggBox.querySelectorAll("[data-sugg-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          suggBox.hidden = true;
          openProductModal(Number(btn.dataset.suggId), false);
        });
      });
    };

    const runSearch = () => {
      window.StyleRackFilters.resetAll();
      window.StyleRackFilters.state.searchQuery = searchInput.value;
      currentPage = 1;
      if (suggBox) suggBox.hidden = true;
      syncSidebarInputs();
      renderCatalog(searchInput.value.trim() ? `Results for "${searchInput.value.trim()}"` : "All Clothing");
      showPage("catalog");
    };

    searchInput?.addEventListener("input", renderSuggestions);
    searchInput?.addEventListener("focus", renderSuggestions);
    document.getElementById("searchSubmitBtn")?.addEventListener("click", runSearch);
    searchInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") runSearch();
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".fk-search-wrap") && suggBox) suggBox.hidden = true;
    });

    // Flipkart Sort Tabs
    document.querySelectorAll("[data-sort]").forEach((tab) => {
      tab.addEventListener("click", () => {
        window.StyleRackFilters.state.sortBy = tab.dataset.sort;
        currentPage = 1;
        syncSidebarInputs();
        renderCatalog();
      });
    });

    // Price radios & Rating/Discount dropdowns
    document.querySelectorAll('input[name="pricePreset"]').forEach((r) => {
      r.addEventListener("change", () => {
        window.StyleRackFilters.state.pricePreset = r.value;
        currentPage = 1;
        renderCatalog();
      });
    });

    document.getElementById("filterRatingSelect")?.addEventListener("change", (e) => {
      window.StyleRackFilters.state.minRating = Number(e.target.value);
      currentPage = 1;
      renderCatalog();
    });

    document.getElementById("filterDiscountSelect")?.addEventListener("change", (e) => {
      window.StyleRackFilters.state.minDiscount = Number(e.target.value);
      currentPage = 1;
      renderCatalog();
    });

    const resetAll = () => {
      window.StyleRackFilters.resetAll();
      currentPage = 1;
      document.getElementById("filterRatingSelect").value = "0";
      document.getElementById("filterDiscountSelect").value = "0";
      if (searchInput) searchInput.value = "";
      syncSidebarInputs();
      renderCatalog();
    };
    document.getElementById("clearAllFiltersBtn")?.addEventListener("click", resetAll);
    document.getElementById("emptyResetFiltersBtn")?.addEventListener("click", resetAll);
    document.getElementById("mobileFilterToggleBtn")?.addEventListener("click", () => {
      document.getElementById("fkFilterSidebar")?.classList.toggle("mobile-open");
    });

    // Drawers & Modals
    document.getElementById("drawerBackdrop")?.addEventListener("click", closeAllDrawers);
    document.getElementById("openCartDrawerBtn")?.addEventListener("click", () => openDrawer("cartDrawer"));
    document.getElementById("openRestockDrawerBtn")?.addEventListener("click", () => {
      window.StyleRackRestock?.renderRestockDrawer();
      openDrawer("restockDrawer");
    });
    document.getElementById("openWishlistDrawerBtn")?.addEventListener("click", () => {
      window.StyleRackWishlist.renderWishlistDrawer();
      openDrawer("wishlistDrawer");
    });
    document.querySelectorAll("[data-close-drawer]").forEach((b) => b.addEventListener("click", closeAllDrawers));
    document.querySelectorAll("[data-close-modal]").forEach((b) => {
      b.addEventListener("click", () => {
        document.getElementById(b.dataset.closeModal).hidden = true;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllDrawers();
        document.getElementById("productDetailModal").hidden = true;
        window.StyleRackAssistant?.close();
      }
    });

    // Cart Coupon & Checkout
    document.getElementById("cartCouponForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      window.StyleRackCart.applyCoupon(document.getElementById("cartCouponInput").value);
    });
    document.getElementById("cartCheckoutBtn")?.addEventListener("click", () => window.StyleRackCart.placeOrder());

    // Theme Toggle
    const savedTheme = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);
    document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(THEME_KEY, next);
    });

    // Newsletter
    document.getElementById("footerNewsletterForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("footerNewsletterEmail").value.trim();
      const msg = document.getElementById("footerNewsletterMsg");
      if (!email || !email.includes("@")) {
        msg.style.color = "#f87171";
        msg.textContent = "Please enter a valid email address.";
        return;
      }
      msg.style.color = "#4ade80";
      msg.textContent = "Subscribed to StyleRack offers!";
      e.target.reset();
    });
  }

  function init() {
    window.StyleRackCart.loadCart();
    window.StyleRackWishlist.loadState();
    window.StyleRackRestock?.loadState();

    buildFilterSidebar();
    renderHomeShelves();
    renderCatalog();
    window.StyleRackCart.renderCart();
    window.StyleRackWishlist.updateCounters();

    initCarousel();
    initTimer();
    bindEvents();
    window.StyleRackAssistant?.init();
  }

  return {
    init,
    showToast,
    refreshAllViews,
    closeAllDrawers,
    openCatalogFromExternal(title) {
      currentPage = 1;
      syncSidebarInputs();
      renderCatalog(title);
      showPage("catalog");
    },
    openProductFromExternal(id, startOn3D) {
      openProductModal(id, startOn3D);
    }
  };
})();

document.addEventListener("DOMContentLoaded", () => {
  window.StyleRackUI.init();
});
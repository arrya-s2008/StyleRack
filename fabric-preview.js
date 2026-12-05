/* ==========================================================================
   StyleRack – Interactive Fabric Reality Preview & Macro Thread Loupe
   Visualizes real weave structure, lighting sheen, drape motion, and live
   fabric properties (breathability, GSM, lustre, stretch) for each garment.
   ========================================================================== */

"use strict";

window.StyleRackFabric = (() => {
  let fabUid = 1;

  const FABRIC_PROFILES = {
    silk: {
      weave: "satin-silk",
      label: "Lustrous Silk / Satin Weave",
      gsm: "145 GSM",
      breathability: 74,
      drape: 95,
      lustre: 94,
      softness: 96,
      season: "Festive Evening & Celebrations",
      feel: "Smooth liquid-like fall with signature diagonal warp sheen that catches ambient studio light."
    },
    cotton: {
      weave: "plain-cotton",
      label: "Combed Breathable Plain Weave",
      gsm: "160 GSM",
      breathability: 96,
      drape: 72,
      lustre: 30,
      softness: 90,
      season: "All-Day Indian Summer & Comfort",
      feel: "Crisp, airy natural yarns allowing continuous airflow and skin-friendly sweat absorption."
    },
    rayon: {
      weave: "viscose-drape",
      label: "Fluid Viscose / Georgette Weave",
      gsm: "130 GSM",
      breathability: 86,
      drape: 94,
      lustre: 62,
      softness: 92,
      season: "Warm Days & Effortless Twilight",
      feel: "Featherlight matte-sheen yarns engineered for soft ruffled movement and flowing pleats."
    },
    denim: {
      weave: "diagonal-twill",
      label: "3×1 Heritage Diagonal Twill",
      gsm: "340 GSM",
      breathability: 62,
      drape: 45,
      lustre: 22,
      softness: 74,
      season: "Year-Round Streetwear & Travel",
      feel: "Dense indigo/black twill ribbing that softens with wear while holding sharp structure."
    },
    twill: {
      weave: "diagonal-twill",
      label: "Crisp Uniform Poly-Cotton Twill",
      gsm: "215 GSM",
      breathability: 80,
      drape: 64,
      lustre: 38,
      softness: 84,
      season: "Daily School & Formal Wear",
      feel: "Crease-resistant tight twill weave holding crisp knife pleats through full school days."
    },
    linen: {
      weave: "linen-slub",
      label: "Slubbed Natural Flax Linen",
      gsm: "175 GSM",
      breathability: 98,
      drape: 68,
      lustre: 42,
      softness: 82,
      season: "Peak Summer & Resort Travel",
      feel: "Signature irregular natural flax slub texture that stays cool and relaxed in high heat."
    },
    wool: {
      weave: "velvet-wool",
      label: "Brushed Suiting / Velvet Pile",
      gsm: "280 GSM",
      breathability: 58,
      drape: 76,
      lustre: 56,
      softness: 91,
      season: "Evening Formals & Cool Weather",
      feel: "Rich tight-twisted yarns offering structured shoulder hold, warmth, and refined texture."
    },
    fleece: {
      weave: "fleece-knit",
      label: "Loopback Heavy Cotton Fleece",
      gsm: "320 GSM",
      breathability: 68,
      drape: 60,
      lustre: 18,
      softness: 95,
      season: "Winter & Air-Conditioned Indoors",
      feel: "Double-knit outer jersey paired with cloud-soft brushed fleece interior."
    }
  };

  function resolveFabricProfile(fabricStr = "", category = "") {
    const f = fabricStr.toLowerCase();
    const c = category.toLowerCase();
    if (f.includes("silk") || f.includes("satin") || f.includes("crepe")) return FABRIC_PROFILES.silk;
    if (f.includes("twill") || f.includes("gabardine") || c.includes("school")) return FABRIC_PROFILES.twill;
    if (f.includes("denim")) return FABRIC_PROFILES.denim;
    if (f.includes("linen")) return FABRIC_PROFILES.linen;
    if (f.includes("wool") || f.includes("velvet") || f.includes("leather")) return FABRIC_PROFILES.wool;
    if (f.includes("fleece") || f.includes("terry") || f.includes("knit")) return FABRIC_PROFILES.fleece;
    if (f.includes("rayon") || f.includes("viscose") || f.includes("chiffon") || f.includes("georgette")) {
      return FABRIC_PROFILES.rayon;
    }
    return FABRIC_PROFILES.cotton;
  }

  function buildWeaveSvg(product, profile, opts) {
    const id = fabUid++;
    const {
      lightMode = "daylight",
      breeze = 35,
      tintHex = null
    } = opts;

    const lightTint =
      lightMode === "golden"
        ? "rgba(251, 191, 36, 0.20)"
        : lightMode === "spotlight"
        ? "rgba(30, 58, 138, 0.22)"
        : "rgba(255, 255, 255, 0.04)";

    let weavePattern = "";
    if (profile.weave === "diagonal-twill") {
      weavePattern = `
        <pattern id="weave_${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,0.20)" stroke-width="1.5"/>
          <line x1="4" y1="0" x2="4" y2="8" stroke="rgba(0,0,0,0.22)" stroke-width="1.5"/>
        </pattern>`;
    } else if (profile.weave === "satin-silk") {
      weavePattern = `
        <pattern id="weave_${id}" width="10" height="6" patternUnits="userSpaceOnUse">
          <line x1="0" y1="1.5" x2="10" y2="1.5" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
          <line x1="0" y1="4.5" x2="10" y2="4.5" stroke="rgba(0,0,0,0.14)" stroke-width="0.9"/>
        </pattern>`;
    } else if (profile.weave === "linen-slub") {
      weavePattern = `
        <pattern id="weave_${id}" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 3 H12 M0 9 H12 M4 0 V12 M10 0 V12" stroke="rgba(255,255,255,0.18)" stroke-width="1.1"/>
          <path d="M0 6 H12 M7 0 V12" stroke="rgba(0,0,0,0.16)" stroke-width="0.9"/>
        </pattern>`;
    } else if (profile.weave === "fleece-knit" || profile.weave === "velvet-wool") {
      weavePattern = `
        <pattern id="weave_${id}" width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 3 Q3.5 0 7 3 M0 6 Q3.5 3 7 6" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.1"/>
        </pattern>`;
    } else {
      weavePattern = `
        <pattern id="weave_${id}" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 3 H6 M3 0 V6" stroke="rgba(255,255,255,0.16)" stroke-width="0.9"/>
          <path d="M0 1 H6 M1 0 V6" stroke="rgba(0,0,0,0.14)" stroke-width="0.7"/>
        </pattern>`;
    }

    const foldAmp = Math.round(8 + (breeze / 100) * 18);
    const sheenOpacity = (profile.lustre / 100) * (lightMode === "spotlight" ? 0.52 : 0.36);

    return `
      <svg viewBox="0 0 400 250" width="100%" height="100%" preserveAspectRatio="none" aria-label="Fabric reality drape and weave of ${product.fabric}">
        <defs>
          <pattern id="fabPhoto_${id}" patternUnits="objectBoundingBox" width="1" height="1">
            <image href="${product.image}" x="0" y="0" width="1" height="1" preserveAspectRatio="xMidYMid slice"/>
          </pattern>
          ${weavePattern}
          <linearGradient id="drapeRibs_${id}" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#0f172a" stop-opacity="0.34"/>
            <stop offset="16%" stop-color="#ffffff" stop-opacity="${sheenOpacity.toFixed(2)}"/>
            <stop offset="32%" stop-color="#0f172a" stop-opacity="0.28"/>
            <stop offset="50%" stop-color="#ffffff" stop-opacity="${(sheenOpacity * 1.15).toFixed(2)}"/>
            <stop offset="68%" stop-color="#0f172a" stop-opacity="0.30"/>
            <stop offset="84%" stop-color="#ffffff" stop-opacity="${sheenOpacity.toFixed(2)}"/>
            <stop offset="100%" stop-color="#0f172a" stop-opacity="0.36"/>
          </linearGradient>
        </defs>
        <path d="M0 0 L400 0 L400 ${240 - foldAmp} Q300 ${248 + foldAmp} 200 ${236 - foldAmp} Q100 ${248 + foldAmp} 0 ${240 - foldAmp} Z" fill="url(#fabPhoto_${id})"/>
        ${tintHex ? `<rect width="400" height="250" fill="${tintHex}" style="mix-blend-mode:color;opacity:0.55;"/>` : ""}
        <rect width="400" height="250" fill="url(#weave_${id})"/>
        <rect width="400" height="250" fill="url(#drapeRibs_${id})" style="mix-blend-mode:multiply;"/>
        <rect width="400" height="250" fill="${lightTint}"/>
      </svg>
    `;
  }

  function renderWidget(container, product, initialColor) {
    if (!container || !product) return;
    const profile = resolveFabricProfile(product.fabric, product.category);
    let lightMode = "daylight";
    let breeze = 42;
    let tintHex = null;
    let activeColorLabel = "Original Fabric Look";

    container.innerHTML = `
      <div class="fab-box">
        <div class="fk-3d-topbar">
          <span class="fk-3d-badge">Fabric Reality · ${profile.label}</span>
          <span class="fk-3d-meta" id="fabMetaTxt">${product.fabric} · ${profile.gsm}</span>
        </div>

        <div class="fab-stage" id="fabMacroStage" title="Hover across swatch for 2.8× thread loupe">
          <div class="fab-svg-wrap" id="fabSvgWrap"></div>
          <div class="fab-loupe" id="fabLoupe" hidden>
            <div class="fab-loupe-inner" id="fabLoupeInner"></div>
            <span class="fab-loupe-tag">2.8× Weave</span>
          </div>
          <span class="fab-hint-pill">Move cursor to inspect 2.8× Macro Weave</span>
        </div>

        <div class="fab-controls-row">
          <div class="fk-3d-btns">
            <button type="button" class="btn btn-xs btn-blue" data-fab-light="daylight">Daylight</button>
            <button type="button" class="btn btn-xs btn-outline" data-fab-light="golden">Warm Gold</button>
            <button type="button" class="btn btn-xs btn-outline" data-fab-light="spotlight">Night Spot</button>
          </div>
          <label class="fk-3d-slider-wrap" style="min-width:145px;">
            <span>Drape Flow</span>
            <input type="range" id="fabBreezeRange" min="0" max="100" value="42" />
          </label>
        </div>

        <p class="fab-feel-note">${profile.feel} Best suited for <strong>${profile.season}</strong>.</p>

        <div class="fab-meters">
          <div class="fab-meter">
            <span>Breathability (${profile.breathability}%)</span>
            <div class="fab-track"><div class="fab-fill" style="width:${profile.breathability}%"></div></div>
          </div>
          <div class="fab-meter">
            <span>Drape &amp; Flow (${profile.drape}%)</span>
            <div class="fab-track"><div class="fab-fill" style="width:${profile.drape}%"></div></div>
          </div>
          <div class="fab-meter">
            <span>Natural Sheen (${profile.lustre}%)</span>
            <div class="fab-track"><div class="fab-fill" style="width:${profile.lustre}%"></div></div>
          </div>
          <div class="fab-meter">
            <span>Skin Softness (${profile.softness}%)</span>
            <div class="fab-track"><div class="fab-fill" style="width:${profile.softness}%"></div></div>
          </div>
        </div>
      </div>
    `;

    const svgWrap = container.querySelector("#fabSvgWrap");
    const stage = container.querySelector("#fabMacroStage");
    const loupe = container.querySelector("#fabLoupe");
    const loupeInner = container.querySelector("#fabLoupeInner");
    const metaTxt = container.querySelector("#fabMetaTxt");
    const breezeInp = container.querySelector("#fabBreezeRange");

    const redraw = () => {
      svgWrap.innerHTML = buildWeaveSvg(product, profile, { lightMode, breeze, tintHex });
      loupeInner.style.backgroundImage = `url("${product.image}")`;
      metaTxt.textContent = `${product.fabric} · ${profile.gsm} · ${activeColorLabel}`;
    };

    redraw();

    container.querySelectorAll("[data-fab-light]").forEach((btn) => {
      btn.addEventListener("click", () => {
        lightMode = btn.dataset.fabLight;
        container.querySelectorAll("[data-fab-light]").forEach((b) => {
          b.classList.toggle("btn-blue", b === btn);
          b.classList.toggle("btn-outline", b !== btn);
        });
        redraw();
      });
    });

    breezeInp?.addEventListener("input", () => {
      breeze = Number(breezeInp.value);
      redraw();
    });

    stage.addEventListener("pointermove", (e) => {
      const rect = stage.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      const px = ((x / rect.width) * 100).toFixed(1);
      const py = ((y / rect.height) * 100).toFixed(1);
      loupe.hidden = false;
      loupe.style.left = `${x - 46}px`;
      loupe.style.top = `${y - 46}px`;
      loupeInner.style.backgroundPosition = `${px}% ${py}%`;
    });

    stage.addEventListener("pointerleave", () => {
      loupe.hidden = true;
    });

    return {
      setColor(colorObj) {
        if (!colorObj) return;
        tintHex = colorObj.hex;
        activeColorLabel = colorObj.name;
        redraw();
      }
    };
  }

  return {
    getFabricProfile: resolveFabricProfile,
    renderWidget
  };
})();
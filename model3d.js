/* ==========================================================================
   StyleRack – Realistic 3D Fashion Model & Sculpted Garment Draping
   Uses cubic Bezier anatomy (Women, Men, Kids), cast cloth shadows, soft
   3D pleat shading, fabric micro-weave overlay, and 360° studio rotation.
   ========================================================================== */

"use strict";

window.StyleRack3D = (() => {
  let uidCounter = 1;

  function shadeHex(hex, percent) {
    const clean = (hex || "#2874f0").replace("#", "");
    if (clean.length !== 6) return hex;
    const num = parseInt(clean, 16);
    const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + percent));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + percent));
    const b = Math.min(255, Math.max(0, (num & 0xff) + percent));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function resolveSilhouette(product) {
    const name = product.name.toLowerCase();
    const cat = product.category;
    if (cat === "School Uniform" || name.includes("school")) return "school-uniform";
    if (cat === "Sarees" || name.includes("saree")) return "saree";
    if (product.gender === "Men" && (cat === "Ethnic Wear" || name.includes("kurta") || name.includes("sherwani"))) {
      return "kurta";
    }
    if (name.includes("kurta") && product.gender === "Kids" && !name.includes("lehenga") && !name.includes("frock")) {
      return "kurta";
    }
    if (cat === "Kurtis" || name.includes("kurti") || name.includes("salwar")) return "kurti";
    if (cat === "Ethnic Wear" || name.includes("anarkali") || name.includes("lehenga") || name.includes("pattu") || name.includes("ghagra")) {
      return "ethnic-dress";
    }
    if (cat === "Skirts" || name.includes("skirt")) return "skirt";
    if (name.includes("slip") || name.includes("cocktail") || name.includes("column") || name.includes("sheath")) {
      return "slip-dress";
    }
    if (name.includes("maxi") || name.includes("sundress") || name.includes("gown") || name.includes("ruffle")) {
      return "maxi-dress";
    }
    if (name.includes("shirt dress") || name.includes("blazer mini")) return "shirt-dress";
    if (cat === "Dresses" || cat === "Girls Clothing" || cat === "Party Wear" || name.includes("dress") || name.includes("frock")) {
      if (product.gender === "Kids" && name.includes("suit")) return "blazer";
      return "wrap-dress";
    }
    if (cat === "Hoodies" || name.includes("hoodie") || name.includes("sweatshirt")) return "hoodie";
    if (cat === "Jackets" || name.includes("blazer") || name.includes("jacket") || name.includes("suit") || name.includes("coat")) {
      return "blazer";
    }
    if (cat === "Jeans" || cat === "Trousers") return "bottoms";
    return "top-outfit";
  }

  function buildRealistic3DSVG(product, options) {
    const uid = uidCounter++;
    const type = resolveSilhouette(product);
    const {
      tintHex,
      applyTint = false,
      angle = 0,
      studioSpot = false
    } = options;

    const isBack = angle > 105 && angle < 255;
    const isKid = product.gender === "Kids";
    const isMan = product.gender === "Men";

    const stroke = applyTint ? shadeHex(tintHex, -55) : "rgba(15, 23, 42, 0.42)";
    const foldDark = "rgba(15, 23, 42, 0.34)";
    const foldLight = "rgba(255, 255, 255, 0.30)";

    const rad = (angle * Math.PI) / 180;
    const lightShift = Math.round(48 + Math.sin(rad) * 26);

    // Pick subtle micro-weave texture based on product.fabric
    const fabLow = (product.fabric || "").toLowerCase();
    const isSilkLike = fabLow.includes("silk") || fabLow.includes("satin") || fabLow.includes("velvet");
    const isTwillLike = fabLow.includes("denim") || fabLow.includes("twill") || fabLow.includes("gabardine");

    const microWeaveDef = isSilkLike
      ? `<pattern id="weave_${uid}" width="8" height="5" patternUnits="userSpaceOnUse">
           <line x1="0" y1="1.5" x2="8" y2="1.5" stroke="rgba(255,255,255,0.14)" stroke-width="0.9"/>
         </pattern>`
      : isTwillLike
      ? `<pattern id="weave_${uid}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
           <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
           <line x1="3.5" y1="0" x2="3.5" y2="7" stroke="rgba(0,0,0,0.14)" stroke-width="1"/>
         </pattern>`
      : `<pattern id="weave_${uid}" width="6" height="6" patternUnits="userSpaceOnUse">
           <path d="M0 3 H6 M3 0 V6" stroke="rgba(255,255,255,0.09)" stroke-width="0.7"/>
         </pattern>`;

    const defs = `
      <defs>
        <pattern id="exactTex_${uid}" patternUnits="objectBoundingBox" width="1" height="1">
          <image href="${product.image}" x="0" y="0" width="1" height="1" preserveAspectRatio="xMidYMid slice" />
        </pattern>
        ${microWeaveDef}
        <radialGradient id="studioBg_${uid}" cx="50%" cy="42%" r="58%">
          <stop offset="0%" stop-color="${studioSpot ? "#334155" : "#ffffff"}" stop-opacity="${studioSpot ? "0.95" : "0.9"}"/>
          <stop offset="100%" stop-color="${studioSpot ? "#0f172a" : "#dbeafe"}" stop-opacity="${studioSpot ? "1" : "0.45"}"/>
        </radialGradient>
        <linearGradient id="cyl3d_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#090d16" stop-opacity="0.40"/>
          <stop offset="${Math.max(12, lightShift - 20)}%" stop-color="#ffffff" stop-opacity="0.14"/>
          <stop offset="${lightShift}%" stop-color="#ffffff" stop-opacity="${isSilkLike ? "0.34" : "0.22"}"/>
          <stop offset="${Math.min(88, lightShift + 22)}%" stop-color="#0f172a" stop-opacity="0.15"/>
          <stop offset="100%" stop-color="#090d16" stop-opacity="0.42"/>
        </linearGradient>
        <linearGradient id="skin3d_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#b9977a"/>
          <stop offset="38%" stop-color="#edd5bf"/>
          <stop offset="72%" stop-color="#e3c5aa"/>
          <stop offset="100%" stop-color="#aa8669"/>
        </linearGradient>
        <linearGradient id="hair3d_${uid}" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stop-color="#372820"/>
          <stop offset="45%" stop-color="#1c1410"/>
          <stop offset="100%" stop-color="#0f0b09"/>
        </linearGradient>
        <linearGradient id="pedestal_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#94a3b8"/>
          <stop offset="50%" stop-color="#f8fafc"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
        <filter id="clothShadow_${uid}" x="-15%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="0" dy="3" stdDeviation="3.2" flood-color="#0f172a" flood-opacity="0.32"/>
        </filter>
        <filter id="foldBlur_${uid}" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.6"/>
        </filter>
      </defs>
    `;

    // Sculpted cubic-Bezier human model geometry matched by Men / Women / Kids
    const bodyTransform = isKid ? 'transform="translate(0, 26) scale(1, 0.92)"' : "";

    const sculptedHead = isBack
      ? `<path d="M137 64 C136 36, 184 36, 183 64 C183 84, 173 94, 160 94 C147 94, 137 84, 137 64 Z" fill="url(#hair3d_${uid})"/>
         ${!isMan ? '<path d="M138 66 Q135 98 143 114 Q160 120 177 114 Q185 98 182 66 Z" fill="url(#hair3d_' + uid + ')"/>' : ""}`
      : `<path d="M140 58 C140 34, 180 34, 180 58 C180 79, 171 91, 160 91 C149 91, 140 79, 140 58 Z" fill="url(#skin3d_${uid})" stroke="#9e7d62" stroke-width="0.9"/>
         <!-- Contoured Hair & Face Framing -->
         <path d="M138 59 C137 32, 183 32, 182 59 C177 45, 168 42, 160 44 C152 42, 143 45, 138 59 Z" fill="url(#hair3d_${uid})"/>
         ${!isMan ? '<path d="M138 56 C133 76, 134 96, 139 112 L145 110 C142 94, 142 75, 142 64 Z" fill="url(#hair3d_' + uid + ')"/><path d="M182 56 C187 76, 186 96, 181 112 L175 110 C178 94, 178 75, 178 64 Z" fill="url(#hair3d_' + uid + ')"/>' : ""}
         <!-- Natural Minimal Facial Contours -->
         <path d="M150 61 Q153 59 156 61 M164 61 Q167 59 170 61" stroke="#4b382a" stroke-width="1.2" fill="none" stroke-linecap="round"/>
         <path d="M159 64 L158 72 L162 72" stroke="#a68166" stroke-width="1" fill="none" stroke-linecap="round"/>
         <path d="M154 78 Q160 82 166 78" stroke="#9d5c50" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;

    // Sculpted neck, shoulders, articulated curved arms & hands
    const armOutX = isMan ? 56 : isKid ? 41 : 45;
    const sculptedTorsoAndLimbs = `
      <!-- Sculpted Neck & Clavicle -->
      <path d="M151 89 L150 107 Q160 113 170 107 L169 89 Z" fill="url(#skin3d_${uid})"/>
      <!-- Natural Left Arm & Hand -->
      <path d="M${160 - armOutX + 6} 112 C${160 - armOutX - 10} 122, ${160 - armOutX - 14} 165, ${160 - armOutX - 17} 195 C${160 - armOutX - 20} 214, ${160 - armOutX - 17} 230, ${160 - armOutX - 12} 236 C${160 - armOutX - 8} 236, ${160 - armOutX - 7} 226, ${160 - armOutX - 8} 212 C${160 - armOutX - 3} 182, ${160 - armOutX + 3} 148, ${160 - armOutX + 12} 130 Z" fill="url(#skin3d_${uid})" stroke="#9e7d62" stroke-width="0.8"/>
      <!-- Natural Right Arm & Hand -->
      <path d="M${160 + armOutX - 6} 112 C${160 + armOutX + 10} 122, ${160 + armOutX + 14} 165, ${160 + armOutX + 17} 195 C${160 + armOutX + 20} 214, ${160 + armOutX + 17} 230, ${160 + armOutX + 12} 236 C${160 + armOutX + 8} 236, ${160 + armOutX + 7} 226, ${160 + armOutX + 8} 212 C${160 + armOutX + 3} 182, ${160 + armOutX - 3} 148, ${160 + armOutX - 12} 130 Z" fill="url(#skin3d_${uid})" stroke="#9e7d62" stroke-width="0.8"/>
      <!-- Articulated Thighs, Calves & Ankles -->
      <path d="M135 270 C131 325, 130 375, 134 426 L146 426 C150 376, 155 326, 157 278 Z" fill="url(#skin3d_${uid})" stroke="#9e7d62" stroke-width="0.8"/>
      <path d="M185 270 C189 325, 190 375, 186 426 L174 426 C170 376, 165 326, 163 278 Z" fill="url(#skin3d_${uid})" stroke="#9e7d62" stroke-width="0.8"/>
      <!-- Studio Footwear -->
      ${
        isMan
          ? `<path d="M128 424 Q138 420 148 425 L149 437 Q137 441 124 437 Z" fill="#1e293b"/>
             <path d="M192 424 Q182 420 172 425 L171 437 Q183 441 196 437 Z" fill="#1e293b"/>`
          : `<path d="M132 425 L147 425 L148 438 Q138 441 129 436 Z" fill="#1e1b24"/>
             <path d="M188 425 L173 425 L172 438 Q182 441 191 436 Z" fill="#1e1b24"/>`
      }
    `;

    // Helper: multi-pass photorealistic garment projection (drop shadow + exact image drape + weave + cylindrical light + color tint + blurred crease folds)
    const drapeCloth = (pathD, foldPaths = "", extraTrim = "") => `
      <g filter="url(#clothShadow_${uid})">
        <path d="${pathD}" fill="url(#exactTex_${uid})" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round"/>
        ${applyTint ? `<path d="${pathD}" fill="${tintHex}" style="mix-blend-mode:color;opacity:0.65;"/>` : ""}
        <path d="${pathD}" fill="url(#weave_${uid})"/>
        <path d="${pathD}" fill="url(#cyl3d_${uid})" style="mix-blend-mode:multiply;"/>
        ${foldPaths ? `<g filter="url(#foldBlur_${uid})">${foldPaths}</g>` : ""}
        ${extraTrim}
      </g>
    `;

    let garmentSvg = "";

    if (type === "wrap-dress") {
      const d = "M121 107 C134 103, 146 106, 160 144 C174 106, 186 103, 199 107 C207 124, 211 144, 206 160 L192 162 C188 176, 185 186, 187 195 C208 242, 226 296, 232 342 C188 358, 132 358, 88 342 C94 296, 112 242, 133 195 C135 186, 132 176, 128 162 L114 160 C109 144, 113 124, 121 107 Z";
      const folds = `
        <path d="M142 198 C134 248, 124 298, 116 344" stroke="${foldDark}" stroke-width="4" fill="none"/>
        <path d="M158 200 C156 250, 152 302, 150 350" stroke="${foldDark}" stroke-width="3.2" fill="none"/>
        <path d="M174 198 C184 248, 196 298, 204 344" stroke="${foldDark}" stroke-width="4" fill="none"/>
        <path d="M166 202 C170 250, 174 300, 178 348" stroke="${foldLight}" stroke-width="2.5" fill="none"/>
      `;
      const trim = isBack
        ? `<path d="M133 195 Q160 205 187 195" fill="none" stroke="${foldDark}" stroke-width="3"/>`
        : `<path d="M142 108 Q160 152 178 108" fill="none" stroke="${stroke}" stroke-width="1.4"/>
           <path d="M132 194 Q160 206 188 194" fill="none" stroke="${foldLight}" stroke-width="3.4"/>`;
      garmentSvg = drapeCloth(d, folds, trim);
    } else if (type === "slip-dress") {
      const d = "M133 127 C148 140, 172 140, 187 127 C192 152, 188 176, 190 198 C202 248, 212 296, 214 344 C178 358, 142 358, 106 344 C108 296, 118 248, 130 198 C132 176, 128 152, 133 127 Z";
      const folds = `
        <path d="M140 204 C135 256, 128 302, 122 344" stroke="${foldDark}" stroke-width="3" fill="none"/>
        <path d="M178 204 C185 256, 192 302, 198 344" stroke="${foldLight}" stroke-width="2.8" fill="none"/>
      `;
      garmentSvg = `
        <path d="M138 106 L138 130 M182 106 L182 130" stroke="${stroke}" stroke-width="2.6"/>
        ${drapeCloth(d, folds, `<path d="M144 146 Q160 162 176 146" fill="none" stroke="${foldLight}" stroke-width="2.2"/>`)}
      `;
    } else if (type === "maxi-dress") {
      const d = "M126 110 C145 124, 175 124, 194 110 C202 126, 206 142, 203 154 L189 162 C185 174, 186 184, 188 192 C214 260, 236 332, 242 400 C188 416, 132 416, 78 400 C84 332, 106 260, 132 192 C134 184, 135 174, 131 162 L117 154 C114 142, 118 126, 126 110 Z";
      const folds = `
        <path d="M138 196 C126 268, 112 336, 102 402" stroke="${foldDark}" stroke-width="4.2" fill="none"/>
        <path d="M160 198 C160 270, 160 338, 160 408" stroke="${foldDark}" stroke-width="3.6" fill="none"/>
        <path d="M182 196 C194 268, 208 336, 218 402" stroke="${foldDark}" stroke-width="4.2" fill="none"/>
      `;
      const tiers = `<path d="M116 260 Q160 272 204 260 M96 334 Q160 348 224 334" fill="none" stroke="${foldDark}" stroke-width="1.6"/>`;
      garmentSvg = drapeCloth(d, folds, tiers);
    } else if (type === "shirt-dress") {
      const d = "M119 107 L201 107 C210 132, 215 156, 212 178 L195 182 L188 196 C202 240, 214 282, 218 322 C180 334, 140 334, 102 322 C106 282, 118 240, 132 196 L125 182 L108 178 C105 156, 110 132, 119 107 Z";
      const folds = `<path d="M144 202 L134 322 M176 202 L186 322" stroke="${foldDark}" stroke-width="3" fill="none"/>`;
      const trim = `<path d="M144 106 L160 124 L176 106" fill="rgba(255,255,255,0.65)" stroke="${stroke}" stroke-width="1.2"/>
        <path d="M160 124 L160 324" stroke="${foldDark}" stroke-width="1.2" stroke-dasharray="4 6"/>
        <rect x="131" y="191" width="58" height="8" rx="3" fill="${foldDark}"/>`;
      garmentSvg = drapeCloth(d, folds, trim);
    } else if (type === "saree") {
      const blouseD = "M127 110 C145 120, 175 120, 193 110 L204 148 L190 154 L188 166 L132 166 L130 154 L116 148 Z";
      const skirtD = "M128 190 L192 190 C208 262, 218 336, 222 406 C180 420, 140 420, 98 406 C102 336, 112 262, 128 190 Z";
      const palluD = isBack
        ? "M134 108 L188 112 C194 176, 196 230, 192 276 L124 260 C128 214, 130 164, 134 108 Z"
        : "M125 108 L178 112 C192 174, 206 226, 214 268 L142 252 C134 206, 128 158, 125 108 Z";
      garmentSvg = `
        ${drapeCloth(blouseD)}
        ${drapeCloth(skirtD, `<path d="M146 196 L138 406 M160 196 L160 412 M174 196 L182 406" stroke="${foldDark}" stroke-width="3.2" fill="none"/>`)}
        ${drapeCloth(palluD, `<path d="M140 124 L176 244 M156 122 L192 248" stroke="${foldDark}" stroke-width="2.6" fill="none"/>`, `<path d="${palluD}" fill="none" stroke="#d4af37" stroke-width="3"/>`)}
        <path d="M104 390 Q160 404 216 390" stroke="#d4af37" stroke-width="6.5" fill="none"/>
      `;
    } else if (type === "ethnic-dress") {
      const d = "M123 108 L197 108 C208 138, 214 170, 214 195 L194 198 L188 194 C216 254, 236 318, 240 378 C186 398, 134 398, 80 378 C84 318, 104 254, 132 194 L126 198 L106 195 C106 170, 112 138, 123 108 Z";
      const folds = `
        <path d="M140 198 L116 378 M160 200 L160 386 M180 198 L204 378" stroke="${foldDark}" stroke-width="4" fill="none"/>
        <path d="M150 200 L138 382 M170 200 L182 382" stroke="${foldLight}" stroke-width="2.6" fill="none"/>
      `;
      const trim = `<path d="M132 194 Q160 206 188 194" fill="none" stroke="#d4af37" stroke-width="3.2"/>
                    <path d="M84 368 Q160 386 236 368" stroke="#d4af37" stroke-width="5" fill="none"/>`;
      garmentSvg = drapeCloth(d, folds, trim);
    } else if (type === "kurti") {
      const d = "M122 110 L198 110 L212 192 L192 196 L188 188 L206 322 Q160 334 114 322 L132 188 L128 196 L108 192 Z";
      garmentSvg = `
        <path d="M130 318 L190 318 L196 420 L166 420 L160 338 L154 420 L124 420 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
        ${drapeCloth(d, `<path d="M146 196 L136 322 M174 196 L184 322" stroke="${foldDark}" stroke-width="3" fill="none"/>`, `<path d="M160 112 L160 156" stroke="#d4af37" stroke-width="2.6"/>`)}
      `;
    } else if (type === "kurta") {
      const d = "M113 110 L207 110 C216 144, 224 184, 226 222 L205 226 L195 148 L196 318 Q160 326 124 318 L125 148 L115 226 L94 222 C96 184, 104 144, 113 110 Z";
      garmentSvg = `
        <path d="M132 316 L188 316 L192 424 L165 424 L160 330 L155 424 L128 424 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
        ${drapeCloth(d, `<path d="M142 180 L138 316 M178 180 L182 316" stroke="${foldDark}" stroke-width="3" fill="none"/>`, `<path d="M146 110 L160 124 L174 110 M160 124 L160 184" fill="none" stroke="#d4af37" stroke-width="2.4"/>`)}
      `;
    } else if (type === "school-uniform") {
      const topD = "M119 107 L201 107 L214 178 L195 182 L190 198 L130 198 L125 182 L106 178 Z";
      const lowerD = product.name.toLowerCase().includes("girl") || product.name.toLowerCase().includes("uniform")
        ? "M130 198 L190 198 L218 326 Q160 338 102 326 Z"
        : "M130 198 L190 198 L194 422 L165 422 L160 300 L155 422 L126 422 Z";
      garmentSvg = `
        ${drapeCloth(topD)}
        ${drapeCloth(lowerD, `<path d="M142 204 L132 326 M160 204 L160 330 M178 204 L188 326" stroke="${foldDark}" stroke-width="3" fill="none"/>`)}
        ${
          isBack
            ? ""
            : `<path d="M142 108 L160 128 L178 108 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
               <path d="M156 124 L164 124 L166 176 L160 186 L154 176 Z" fill="#1e3a8a" stroke="#0f172a" stroke-width="0.9"/>
               <rect x="130" y="195" width="60" height="7" rx="2" fill="#1e293b"/>`
        }
      `;
    } else if (type === "skirt") {
      const skirtD = "M132 198 L188 198 L224 336 Q160 352 96 336 Z";
      garmentSvg = `
        <path d="M124 110 L196 110 L210 176 L192 180 L190 198 L130 198 L128 180 L110 176 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
        ${drapeCloth(skirtD, `<path d="M144 202 L132 336 M160 202 L160 342 M176 202 L188 336" stroke="${foldDark}" stroke-width="3.2" fill="none"/>`)}
      `;
    } else if (type === "hoodie") {
      const d = "M113 109 L207 109 C218 144, 224 184, 226 222 L206 226 L194 146 L194 256 L126 256 L126 146 L114 226 L94 222 C96 184, 102 144, 113 109 Z";
      garmentSvg = `
        <path d="M135 90 Q160 72 185 90 L198 112 L122 112 Z" fill="url(#exactTex_${uid})" stroke="${stroke}" stroke-width="1.2"/>
        ${drapeCloth(d, "", `<rect x="139" y="198" width="42" height="30" rx="5" fill="${foldDark}"/>`)}
        <path d="M128 256 L192 256 L196 422 L166 422 L160 302 L154 422 L124 422 Z" fill="#1e3a5f" stroke="#0f172a" stroke-width="1.2"/>
      `;
    } else if (type === "blazer") {
      const d = "M111 109 L146 109 L160 176 L174 109 L209 109 C218 144, 224 184, 226 222 L206 226 L194 150 L196 270 L124 270 L126 150 L114 226 L94 222 C96 184, 102 144, 111 109 Z";
      garmentSvg = `
        <path d="M128 110 L192 110 L190 245 L130 245 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
        ${drapeCloth(d)}
        <path d="M128 270 L192 270 L195 422 L166 422 L160 304 L154 422 L125 422 Z" fill="#27272a" stroke="#111827" stroke-width="1.2"/>
      `;
    } else if (type === "bottoms") {
      const legsD = "M128 250 L192 250 L196 426 L166 426 L160 302 L154 426 L124 426 Z";
      garmentSvg = `
        <path d="M124 110 L196 110 L208 176 L190 180 L190 252 L130 252 L130 180 L112 176 Z" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.2"/>
        ${drapeCloth(legsD, `<path d="M142 260 L138 424 M178 260 L182 424" stroke="${foldDark}" stroke-width="2.6" fill="none"/>`)}
      `;
    } else {
      const topD = "M115 110 L205 110 C212 134, 217 156, 219 178 L196 182 L192 146 L192 254 L128 254 L128 146 L124 182 L101 178 C103 156, 108 134, 115 110 Z";
      garmentSvg = `
        ${drapeCloth(topD, `<path d="M144 168 L142 250 M176 168 L178 250" stroke="${foldDark}" stroke-width="2.5" fill="none"/>`)}
        <path d="M130 254 L190 254 L194 424 L166 424 L160 302 L154 424 L126 424 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1.2"/>
      `;
    }

    const pedestal = `
      <ellipse cx="160" cy="444" rx="76" ry="13" fill="url(#pedestal_${uid})" opacity="0.72"/>
      <ellipse cx="160" cy="441" rx="64" ry="8" fill="rgba(15, 23, 42, 0.25)"/>
    `;

    return `<svg viewBox="0 0 320 460" width="275" height="390" aria-label="Realistic 3D model wearing ${product.name}">
      ${defs}
      <rect x="0" y="0" width="320" height="460" rx="8" fill="url(#studioBg_${uid})"/>
      ${pedestal}
      <g ${bodyTransform}>
        ${sculptedHead}
        ${sculptedTorsoAndLimbs}
        ${garmentSvg}
      </g>
    </svg>`;
  }

  function renderWidget(container, product, initialColor) {
    if (!container || !product) return;
    let angle = 0;
    let zoom = 1;
    let applyTint = false;
    let studioSpot = false;
    let spinTimer = null;
    let currentColorHex = initialColor?.hex || product.colors[0]?.hex || "#d94e34";
    let currentColorName = "Original Dress Design";

    container.innerHTML = `
      <div class="fk-3d-box">
        <div class="fk-3d-topbar">
          <span class="fk-3d-badge">Realistic 3D Model · Wearing Exact Outfit</span>
          <span class="fk-3d-meta" id="fk3dMeta">${currentColorName} · 0°</span>
        </div>
        <div class="fk-3d-stage" id="fk3dStage" title="Drag left or right to rotate 3D model">
          <div class="fk-3d-turntable" id="fk3dTurntable"></div>
        </div>
        <div class="fk-3d-controls">
          <label class="fk-3d-slider-wrap">
            <span>Rotate 360°</span>
            <input type="range" id="fk3dRotateInput" min="0" max="360" value="0" />
          </label>
          <div class="fk-3d-btns">
            <button type="button" class="btn btn-xs btn-blue" data-ang="0">Front</button>
            <button type="button" class="btn btn-xs btn-outline" data-ang="38">3/4</button>
            <button type="button" class="btn btn-xs btn-outline" data-ang="70">Side</button>
            <button type="button" class="btn btn-xs btn-outline" data-ang="180">Back</button>
            <button type="button" class="btn btn-xs btn-outline" id="fk3dSpinBtn">Auto Spin</button>
            <button type="button" class="btn btn-xs btn-outline" id="fk3dLightBtn">Studio Dark</button>
            <button type="button" class="btn btn-xs btn-outline" id="fk3dZoomBtn">Zoom</button>
            <button type="button" class="btn btn-xs btn-outline" id="fk3dOrigBtn">Exact Design</button>
          </div>
        </div>
      </div>
    `;

    const turntable = container.querySelector("#fk3dTurntable");
    const slider = container.querySelector("#fk3dRotateInput");
    const meta = container.querySelector("#fk3dMeta");
    const stage = container.querySelector("#fk3dStage");
    const spinBtn = container.querySelector("#fk3dSpinBtn");
    const lightBtn = container.querySelector("#fk3dLightBtn");

    const redraw = () => {
      if (!document.body.contains(turntable)) {
        if (spinTimer) clearInterval(spinTimer);
        return;
      }
      turntable.innerHTML = buildRealistic3DSVG(product, {
        tintHex: currentColorHex,
        applyTint,
        angle,
        studioSpot
      });
      const rad = (angle * Math.PI) / 180;
      const scaleX = (0.74 + 0.26 * Math.abs(Math.cos(rad))) * zoom;
      turntable.style.transform = `perspective(880px) rotateY(${angle}deg) scale(${scaleX.toFixed(3)}, ${zoom})`;
      meta.textContent = `${applyTint ? `Tint: ${currentColorName}` : "Exact Dress"} · ${angle}°`;
    };

    redraw();

    slider.addEventListener("input", () => {
      angle = Number(slider.value);
      redraw();
    });

    container.querySelectorAll("[data-ang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (spinTimer) {
          clearInterval(spinTimer);
          spinTimer = null;
          spinBtn.textContent = "Auto Spin";
          spinBtn.className = "btn btn-xs btn-outline";
        }
        angle = Number(btn.dataset.ang);
        slider.value = String(angle);
        redraw();
      });
    });

    spinBtn.addEventListener("click", () => {
      if (spinTimer) {
        clearInterval(spinTimer);
        spinTimer = null;
        spinBtn.textContent = "Auto Spin";
        spinBtn.className = "btn btn-xs btn-outline";
      } else {
        spinBtn.textContent = "Stop Spin";
        spinBtn.className = "btn btn-xs btn-blue";
        spinTimer = setInterval(() => {
          if (!document.body.contains(turntable)) {
            clearInterval(spinTimer);
            spinTimer = null;
            return;
          }
          angle = (angle + 6) % 360;
          slider.value = String(angle);
          redraw();
        }, 55);
      }
    });

    lightBtn?.addEventListener("click", () => {
      studioSpot = !studioSpot;
      lightBtn.classList.toggle("btn-blue", studioSpot);
      lightBtn.classList.toggle("btn-outline", !studioSpot);
      lightBtn.textContent = studioSpot ? "Studio Bright" : "Studio Dark";
      redraw();
    });

    container.querySelector("#fk3dZoomBtn").addEventListener("click", () => {
      zoom = zoom === 1 ? 1.24 : 1;
      redraw();
    });

    container.querySelector("#fk3dOrigBtn").addEventListener("click", () => {
      applyTint = false;
      currentColorName = "Original Dress Design";
      redraw();
    });

    let dragging = false;
    let startX = 0;
    let startAngle = 0;
    stage.addEventListener("pointerdown", (e) => {
      dragging = true;
      startX = e.clientX;
      startAngle = angle;
      stage.setPointerCapture?.(e.pointerId);
    });
    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      angle = ((startAngle + Math.round((e.clientX - startX) * 0.9)) % 360 + 360) % 360;
      slider.value = String(angle);
      redraw();
    });
    const endDrag = () => {
      dragging = false;
    };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    return {
      setColor(colorObj) {
        if (!colorObj) return;
        currentColorHex = colorObj.hex;
        currentColorName = colorObj.name;
        applyTint = true;
        redraw();
      },
      resetOriginal() {
        applyTint = false;
        currentColorName = "Original Dress Design";
        redraw();
      }
    };
  }

  return { renderWidget };
})();
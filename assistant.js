/* ==========================================================================
   StyleRack – Google AI-Style Fashion & General Q&A Personal Assistant
   Answers any dress, styling, fabric, sizing, store, calculation, and general
   fashion question with structured AI explanations + live clickable outfits.
   ========================================================================== */

"use strict";

window.StyleRackAssistant = (() => {
  const QUICK_PROMPTS = [
    "Best dress for a summer wedding?",
    "Difference between Anarkali, Lehenga & Saree",
    "Zara & Mango women dresses under ₹2000",
    "How to wash silk sarees & rayon dresses?",
    "Size guide for Women, Men & Kids",
    "Compare Zara vs Biba prices",
    "Kids school uniforms",
    "Show my restock alerts"
  ];

  const RECOGNIZED_BRANDS = [
    "Allen Solly",
    "Biba Girls",
    "Biba",
    "Fabindia",
    "Gini & Jony",
    "H&M",
    "Hopscotch",
    "Levi's",
    "Mango",
    "Manyavar",
    "Marks & Spencer",
    "Max Kids",
    "Peter England",
    "Raymond Uniforms",
    "Raymond",
    "Vero Moda",
    "W",
    "Zara"
  ];

  let initialized = false;
  let msgHistoryEl = null;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function getCatalogProducts() {
    return window.StyleRackCatalog?.PRODUCTS || window.SRProducts || [];
  }

  function getCatalogColors() {
    return window.StyleRackCatalog?.COLOR_OPTIONS || [];
  }

  /* ------------------------------------------------------------------------
     Structured Dress, Fashion, Store, Math & General Q&A Brain
     ------------------------------------------------------------------------ */
  function answerKnowledgeAndDressQuestion(rawText) {
    const q = rawText.toLowerCase().trim();
    const PRODUCTS = getCatalogProducts();

    // 1. Safe Math & Discount Calculator (e.g. "20% off 2499", "1499 + 899", "STYLE10 on 2000")
    const pctMatch = q.match(/(\d+(?:\.\d+)?)\s*%\s*(?:off|discount)?\s*(?:of|on|from)?\s*₹?\s*(\d+(?:\.\d+)?)/);
    if (pctMatch) {
      const pct = Number(pctMatch[1]);
      const base = Number(pctMatch[2]);
      if (pct <= 100 && base > 0) {
        const saved = Math.round((base * pct) / 100);
        const finalPrice = base - saved;
        return {
          title: "Instant Price & Discount Calculation",
          answerHtml: `
            <p>With <strong>${pct}% off</strong> on <strong>₹${base.toLocaleString("en-IN")}</strong>:</p>
            <ul>
              <li><strong>Discount Saved:</strong> ₹${saved.toLocaleString("en-IN")}</li>
              <li><strong>Final Payable:</strong> ₹${finalPrice.toLocaleString("en-IN")} ${finalPrice >= 999 ? "(Qualifies for FREE Delivery!)" : "(Add ₹" + (999 - finalPrice) + " more for free delivery)"}</li>
            </ul>
          `,
          followUps: ["Under ₹999 dresses", "Check my cart & coupon"]
        };
      }
    }

    const style10Match = q.match(/style10.*₹?\s*(\d+)|₹?\s*(\d+).*style10/);
    if (style10Match) {
      const amt = Number(style10Match[1] || style10Match[2]);
      if (amt > 0) {
        const off = Math.round(amt * 0.1);
        return {
          title: "STYLE10 Coupon Breakdown (10% Off)",
          answerHtml: `<p>On <strong>₹${amt.toLocaleString("en-IN")}</strong>, applying <strong>STYLE10</strong> saves <strong>₹${off.toLocaleString("en-IN")}</strong> — your total becomes <strong>₹${(amt - off).toLocaleString("en-IN")}</strong>.</p>`,
          followUps: ["Check my cart & coupon"]
        };
      }
    }

    if (/^[0-9+\-*/().\s₹]+$/.test(q.replace(/what is|calculate|solve|equals|=\?/gi, "").trim()) && /[+\-*/]/.test(q)) {
      const expr = q.replace(/[^0-9+\-*/().]/g, "");
      try {
        if (/^[0-9+\-*/().\s]+$/.test(expr)) {
          const val = Function(`"use strict"; return (${expr});`)();
          if (Number.isFinite(val)) {
            return {
              title: "Quick Calculation",
              answerHtml: `<p><code>${escapeHtml(expr)}</code> = <strong>${val.toLocaleString("en-IN")}</strong></p>`,
              followUps: ["Under ₹999 dresses"]
            };
          }
        }
      } catch {
        // Ignore malformed math expression
      }
    }

    // 2. Store Policy, Delivery, Returns, Coupon, Inventory & Brand Stats
    if (/\b(delivery|shipping|free delivery|charges|how fast|when will)\b/.test(q)) {
      return {
        title: "Delivery & Shipping Info",
        answerHtml: `
          <ul>
            <li><strong>FREE Delivery</strong> automatically on orders of <strong>₹999 or above</strong>.</li>
            <li>Orders below ₹999 carry a flat <strong>₹40</strong> shipping fee.</li>
            <li>Track progress live using the Free Delivery meter inside your Cart drawer.</li>
          </ul>
        `,
        followUps: ["Under ₹999 dresses", "Check my cart & coupon"]
      };
    }

    if (/\b(return|exchange|refund|policy|warranty|guarantee)\b/.test(q)) {
      return {
        title: "Returns & Exchange Policy",
        answerHtml: `<p>All clothing items on StyleRack come with an easy <strong>10 Days Return &amp; Exchange</strong> policy across Women, Men, and Kids sections.</p>`,
        followUps: ["Delivery charges info", "Apply coupon STYLE10"]
      };
    }

    if (/\b(3d|try on|virtual|mannequin|rotate)\b/.test(q)) {
      return {
        title: "How StyleRack 3D Dress Preview Works",
        answerHtml: `
          <ul>
            <li>Click <strong>3D View</strong> on any product card (or open a dress and choose <em>3D Model Wearing This</em>).</li>
            <li>The mannequin automatically tailors the garment silhouette and drapes the <strong>exact dress print &amp; fabric</strong> onto age/gender-accurate proportions.</li>
            <li>Drag to rotate <strong>360°</strong>, switch <strong>Front / 3/4 / Side / Back</strong>, toggle <strong>Auto Spin</strong>, or preview colour tints!</li>
          </ul>
        `,
        filterSpec: { onlyDresses: true, sortBy: "popular" },
        followUps: ["Zara & Mango women dresses under ₹2000"]
      };
    }

    if (/\b(how many|total items|total dresses|catalog|brands you have|count|inventory)\b/.test(q)) {
      const w = PRODUCTS.filter((p) => p.gender === "Women").length;
      const m = PRODUCTS.filter((p) => p.gender === "Men").length;
      const k = PRODUCTS.filter((p) => p.gender === "Kids").length;
      const d = PRODUCTS.filter((p) => p.isDress).length;
      const su = PRODUCTS.filter((p) => p.category === "School Uniform").length;
      const brands = [...new Set(PRODUCTS.map((p) => p.brand))];
      return {
        title: "StyleRack Live Catalog Summary",
        answerHtml: `
          <ul>
            <li><strong>Total Products:</strong> ${PRODUCTS.length} clothing items across <strong>${brands.length} top brands</strong></li>
            <li><strong>Women:</strong> ${w} | <strong>Men:</strong> ${m} | <strong>Kids:</strong> ${k} (including ${su} School Uniforms)</li>
            <li><strong>All Dresses:</strong> ${d} styles ready to browse &amp; view in 3D</li>
          </ul>
        `,
        followUps: ["Sort branded dresses A-Z", "Kids school uniforms"]
      };
    }

    // 3. Brand vs Brand or Category Price Comparisons
    const mentionedBrands = RECOGNIZED_BRANDS.filter((b) => {
      const esc = b.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`).test(q);
    });
    if (/\b(compare|vs|versus|difference between|cheaper|better)\b/.test(q) && mentionedBrands.length >= 2) {
      const rows = mentionedBrands.slice(0, 3).map((b) => {
        const items = PRODUCTS.filter((p) => p.brand === b);
        if (!items.length) return `<li><strong>${b}:</strong> 0 items currently listed</li>`;
        const prices = items.map((p) => p.price);
        const minP = Math.min(...prices);
        const maxP = Math.max(...prices);
        const avgP = Math.round(prices.reduce((s, x) => s + x, 0) / items.length);
        return `<li><strong>${b}:</strong> ${items.length} items · ₹${minP.toLocaleString("en-IN")} – ₹${maxP.toLocaleString("en-IN")} (Avg ₹${avgP.toLocaleString("en-IN")})</li>`;
      });
      return {
        title: `Brand Comparison: ${mentionedBrands.join(" vs ")}`,
        answerHtml: `<ul>${rows.join("")}</ul>`,
        filterSpec: { brands: mentionedBrands.slice(0, 2), sortBy: "brand-asc" },
        followUps: ["Sort branded dresses A-Z"]
      };
    }

    // 4. Dress & Ethnic Difference / Styling Questions
    if (/\b(difference|vs|anarkali|lehenga|saree|salwar|kurti)\b/.test(q) && /\b(what|explain|difference|between|compare|vs|tell me|how)\b/.test(q)) {
      return {
        title: "Indian Ethnic Dress Guide",
        answerHtml: `
          <ul>
            <li><strong>Anarkali Dress:</strong> A long, flowy frock-style flared kurta reaching ankle/calf length — great for weddings, sangeet &amp; effortless twirl.</li>
            <li><strong>Lehenga Choli:</strong> A dramatic pleated long skirt paired with a fitted blouse (choli) &amp; dupatta — the classic festive &amp; bridal showstopper.</li>
            <li><strong>Saree:</strong> An unstitched 5.5–6m handloom/silk drape (like Banarasi or Kanjeevaram) styled over a blouse &amp; petticoat.</li>
            <li><strong>Kurti / Salwar Suit:</strong> Everyday comfortable tunic paired with palazzo, trousers, or churidar.</li>
          </ul>
        `,
        filterSpec: { categories: ["Ethnic Wear", "Sarees", "Kurtis"], sortBy: "popular" },
        followUps: ["Biba & Fabindia ethnic sarees", "Kids ethnic wear & girls frocks"]
      };
    }

    if (/\b(size|sizing|measurement|fit|which size|chart|height|age)\b/.test(q)) {
      return {
        title: "StyleRack Complete Size Guide",
        answerHtml: `
          <ul>
            <li><strong>Women (XS – 2XL):</strong> XS (32" bust), S (34"), M (36"), L (38"), XL (40"), 2XL (42"). Sarees come in <strong>Free Size</strong> with blouse piece.</li>
            <li><strong>Men (S – 2XL):</strong> S (38" chest), M (40"), L (42"), XL (44"), 2XL (46").</li>
            <li><strong>Kids &amp; School Uniforms:</strong> <code>0-6M / 6-12M / 12-24M</code> (Infants), <code>2-4Y</code> (Toddler), <code>4-6Y / 6-8Y / 8-10Y / 10-12Y</code> (Juniors).</li>
          </ul>
        `,
        followUps: ["Kids school uniforms", "Zara & Mango women dresses under ₹2000"]
      };
    }

    if (/\b(wash|care|clean|iron|fabric|silk|rayon|viscose|cotton|denim|linen|velvet|georgette|chiffon|polyester)\b/.test(q) && /\b(how|what|why|best|care|wash|difference|good|breathable|summer)\b/.test(q)) {
      return {
        title: "Fabric & Wash Care Advisor",
        answerHtml: `
          <ul>
            <li><strong>Cotton &amp; Linen Blend:</strong> Most breathable fabrics for Indian summers &amp; school wear. Machine wash cold, dry in shade.</li>
            <li><strong>Viscose Rayon &amp; Chiffon:</strong> Soft, flowy drape ideal for wrap &amp; maxi dresses. Gentle cold hand wash; do not wring.</li>
            <li><strong>Banarasi / Kanjeevaram Silk &amp; Velvet:</strong> Dry clean recommended to protect zari borders and sheen.</li>
            <li><strong>Denim &amp; Twill:</strong> Wash inside-out in cold water to preserve rich indigo and black dyes.</li>
          </ul>
        `,
        followUps: ["Summer floral dresses", "Banarasi silk sarees"]
      };
    }

    if (/\b(wedding|party|reception|cocktail|engagement|date|evening|festive|diwali)\b/.test(q) && /\b(what|suggest|best|wear|dress|outfit|recommend|should|idea)\b/.test(q)) {
      const genderFilter = /\b(men|man|boy)\b/.test(q) && !/\b(women|girl)\b/.test(q) ? ["Men"] : /\b(women|girl)\b/.test(q) ? ["Women"] : [];
      return {
        title: "Party, Wedding & Festive Outfit Advisor",
        answerHtml: `
          <ul>
            <li><strong>Evening &amp; Cocktail:</strong> Velvet/Satin cocktail slip dresses, column gowns, or tailored structured blazers.</li>
            <li><strong>Indian Weddings &amp; Diwali:</strong> Women's Kanjeevaram silk sarees, bridal lehengas, yellow anarkalis; Men's Manyavar embroidered kurtas &amp; Indo-Western sherwanis; Kids' ethnic pattu sets &amp; lehenga cholis!</li>
          </ul>
        `,
        filterSpec: { genders: genderFilter, categories: genderFilter[0] === "Men" ? ["Ethnic Wear", "Jackets"] : ["Dresses", "Ethnic Wear", "Sarees"], sortBy: "rating-desc" },
        followUps: ["Biba & Fabindia ethnic sarees", "Men wedding sherwanis"]
      };
    }

    if (/\b(summer|beach|vacation|resort|hot|heat)\b/.test(q) && /\b(what|suggest|best|wear|dress|outfit|recommend|should)\b/.test(q)) {
      return {
        title: "Summer & Resort Dress Recommendation",
        answerHtml: `<p>For warm weather or beach days, go for breathable <strong>Cotton Sundresses</strong>, airy <strong>Boho Tiered Midis</strong>, and lightweight <strong>Floral Wrap Dresses</strong> in bright ivory, coral, or sky blue.</p>`,
        filterSpec: { onlyDresses: true, maxPrice: 1599, sortBy: "rating-desc" },
        followUps: ["Under ₹999 dresses", "White or floral dresses"]
      };
    }

    if (/\b(office|interview|work|formal|meeting|professional)\b/.test(q) && /\b(what|suggest|best|wear|dress|outfit|recommend|should)\b/.test(q)) {
      return {
        title: "Workwear & Interview Style Guide",
        answerHtml: `<p>Pair crisp <strong>Peter England / Allen Solly White Oxford Shirts</strong> or tailored <strong>Raymond Suits</strong> for Men, and structured <strong>Zara Blazer Dresses</strong>, poplin blouses, or straight <strong>Fabindia Chanderi Kurtis</strong> for Women.</p>`,
        filterSpec: { categories: ["Shirts", "Jackets", "Kurtis", "Dresses"], sortBy: "rating-desc" },
        followUps: ["Men formal blazers", "Women blazer dresses"]
      };
    }

    if (/\b(color|colour|combination|match|skin tone|pair with|goes with|trend)\b/.test(q)) {
      return {
        title: "Color Pairing & Trend Advice",
        answerHtml: `
          <ul>
            <li><strong>Classic Contrasts:</strong> Pair Ivory/White tops with Navy, Indigo, or Black; Crimson/Gold for evening &amp; festive glow.</li>
            <li><strong>2026 Trending Shades:</strong> Butter Yellow, Sage/Olive Green, Sapphire Blue, and Velvet Crimson are top picks across Zara, Mango &amp; Biba collections!</li>
          </ul>
        `,
        followUps: ["Yellow dresses", "Crimson party dresses"]
      };
    }

    if (/\b(who made|who built|who are you|what is stylerack|about stylerack|google ai|what can you do)\b/.test(q)) {
      return {
        title: "About StyleRack & Personal Assistant",
        answerHtml: `<p>I am your <strong>StyleRack AI Fashion Assistant</strong>! You can ask me general dress/styling/care questions, compare brands, calculate coupon discounts, track Restock Alerts, view 3D dress previews, or search all <strong>${PRODUCTS.length} clothing items</strong> across Women, Men, Kids &amp; School Uniforms.</p>`,
        followUps: ["Compare Zara vs Biba prices", "How does 3D model work?"]
      };
    }

    return null;
  }

  function parseAssistantIntent(rawText) {
    const q = rawText.toLowerCase().trim();
    const PRODUCTS = getCatalogProducts();
    const COLOR_OPTIONS = getCatalogColors();

    if (/^(hi|hello|hey|good morning|good evening|namaste|help|menu)\b/.test(q)) {
      return { kind: "greeting" };
    }
    if (/\b(restock|notify me|out of stock|alert|sold out)\b/.test(q)) {
      return { kind: "restock" };
    }
    if (/\b(my cart|cart total|in my bag|open cart|show cart|coupon code)\b/.test(q)) {
      return { kind: "cart" };
    }
    if (/\b(my wishlist|open wishlist|show wishlist|saved items)\b/.test(q)) {
      return { kind: "wishlist" };
    }

    const qaResult = answerKnowledgeAndDressQuestion(rawText);

    const spec = {
      genders: [...(qaResult?.filterSpec?.genders || [])],
      categories: [...(qaResult?.filterSpec?.categories || [])],
      brands: [...(qaResult?.filterSpec?.brands || [])],
      colors: [],
      onlyDresses: Boolean(qaResult?.filterSpec?.onlyDresses),
      maxPrice: qaResult?.filterSpec?.maxPrice ?? null,
      minPrice: null,
      sortBy: qaResult?.filterSpec?.sortBy || "popular"
    };

    if (!spec.genders.length) {
      if (/\b(women|woman|ladies|female|her|bridal)\b/.test(q)) spec.genders.push("Women");
      if (/\b(men|man|mens|gents|him|his)\b/.test(q) && !/\bwomen\b/.test(q)) spec.genders.push("Men");
      if (/\b(kid|kids|child|children|girl|girls|boy|boys|baby|toddler|school|student)\b/.test(q)) {
        if (!spec.genders.includes("Kids")) spec.genders.push("Kids");
      }
    }

    RECOGNIZED_BRANDS.forEach((brand) => {
      const bLow = brand.toLowerCase();
      const esc = bLow.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`);
      if (rx.test(q) && !spec.brands.some((x) => x.toLowerCase().includes(bLow))) {
        spec.brands.push(brand);
      }
    });
    if (/\blevis\b/.test(q) && !spec.brands.includes("Levi's")) spec.brands.push("Levi's");
    if (/\bhm\b/.test(q) && !spec.brands.includes("H&M")) spec.brands.push("H&M");

    if (!qaResult?.filterSpec?.categories) {
      if (/\b(school|uniform|pinafore)\b/.test(q)) spec.categories.push("School Uniform");
      if (/\bsaree|sari|sarees\b/.test(q)) spec.categories.push("Sarees");
      if (/\bkurti|kurtis|salwar\b/.test(q)) spec.categories.push("Kurtis");
      if (/\b(ethnic|traditional|lehenga|anarkali|sherwani|kurta|festive|wedding|diwali)\b/.test(q)) {
        if (!spec.categories.includes("Ethnic Wear")) spec.categories.push("Ethnic Wear");
        if (/\bethnic\b/.test(q) && !spec.genders.includes("Men")) {
          if (!spec.categories.includes("Sarees")) spec.categories.push("Sarees");
          if (!spec.categories.includes("Kurtis")) spec.categories.push("Kurtis");
        }
      }
      if (/\b(dress|dresses|gown|gowns|frock|frocks|sundress|midi|maxi|slip dress|party wear)\b/.test(q)) {
        spec.onlyDresses = true;
      }
      if (/\bt-?shirt|tees?\b/.test(q)) spec.categories.push("T-shirts");
      if (/\bshirt|shirts\b/.test(q) && !/\bt-?shirt\b/.test(q)) spec.categories.push("Shirts");
      if (/\bhoodie|hoodies|sweatshirt\b/.test(q)) spec.categories.push("Hoodies");
      if (/\b(jacket|blazer|suit|coat)\b/.test(q)) spec.categories.push("Jackets");
      if (/\bjeans|denim\b/.test(q)) spec.categories.push("Jeans");
      if (/\btrouser|chinos|pants\b/.test(q)) spec.categories.push("Trousers");
      if (/\bskirt|skirts\b/.test(q)) spec.categories.push("Skirts");
    }

    COLOR_OPTIONS.forEach((c) => {
      if (q.includes(c.name.toLowerCase())) spec.colors.push(c.name);
    });
    if (/\bred\b/.test(q) && !spec.colors.includes("Crimson")) spec.colors.push("Crimson");
    if (/\bgreen\b/.test(q) && !spec.colors.includes("Olive")) spec.colors.push("Olive");

    const underMatch = q.match(/(?:under|below|less than|max|within|upto|up to)\s*₹?\s*(\d+)/);
    if (underMatch) spec.maxPrice = Number(underMatch[1]);
    else if (/\b(budget|cheap|affordable)\b/.test(q) && spec.maxPrice === null) spec.maxPrice = 999;

    const aboveMatch = q.match(/(?:above|over|min|more than)\s*₹?\s*(\d+)/);
    if (aboveMatch) spec.minPrice = Number(aboveMatch[1]);
    if (/\b(luxury|premium)\b/.test(q) && !spec.minPrice) spec.minPrice = 2000;

    if (/\b(brand|brands)\b/.test(q) && /\b(z-?a|desc|reverse)\b/.test(q)) spec.sortBy = "brand-desc";
    else if (/\b(sort|order|by)\s*(by\s*)?brand\b|\bbranded\b/.test(q)) spec.sortBy = "brand-asc";
    else if (/\b(cheap|cheapest|lowest|low to high)\b/.test(q)) spec.sortBy = "price-asc";
    else if (/\b(expensive|highest price|high to low)\b/.test(q)) spec.sortBy = "price-desc";
    else if (/\b(rating|best rated|top rated)\b/.test(q)) spec.sortBy = "rating-desc";
    else if (/\b(newest|latest|new arrivals)\b/.test(q)) spec.sortBy = "newest";

    const hasExplicitCriteria =
      spec.genders.length > 0 ||
      spec.categories.length > 0 ||
      spec.brands.length > 0 ||
      spec.colors.length > 0 ||
      spec.onlyDresses ||
      spec.maxPrice !== null ||
      spec.minPrice !== null;

    if (qaResult && !hasExplicitCriteria) {
      return { kind: "qa", qaResult, matches: [], spec };
    }

    let matches = PRODUCTS.filter((p) => {
      if (spec.genders.length && !spec.genders.includes(p.gender)) return false;
      if (spec.categories.length && !spec.categories.includes(p.category)) return false;
      if (spec.onlyDresses && !p.isDress && p.category !== "Dresses") {
        if (!(q.includes("school") && p.category === "School Uniform")) return false;
      }
      if (spec.brands.length && !spec.brands.includes(p.brand)) return false;
      if (spec.colors.length && !p.colors?.some((c) => spec.colors.includes(c.name))) return false;
      if (spec.maxPrice !== null && p.price > spec.maxPrice) return false;
      if (spec.minPrice !== null && p.price < spec.minPrice) return false;
      return true;
    });

    if (!hasExplicitCriteria && window.StyleRackFilters) {
      window.StyleRackFilters.resetAll();
      window.StyleRackFilters.state.searchQuery = rawText;
      matches = window.StyleRackFilters.getFilteredProducts();
      window.StyleRackFilters.resetAll();
    } else {
      const sorted = [...matches];
      if (spec.sortBy === "brand-asc") sorted.sort((a, b) => a.brand.localeCompare(b.brand, "en", { sensitivity: "base" }) || (b.popularity || 0) - (a.popularity || 0));
      else if (spec.sortBy === "brand-desc") sorted.sort((a, b) => b.brand.localeCompare(a.brand, "en", { sensitivity: "base" }) || (b.popularity || 0) - (a.popularity || 0));
      else if (spec.sortBy === "price-asc") sorted.sort((a, b) => a.price - b.price || (b.popularity || 0) - (a.popularity || 0));
      else if (spec.sortBy === "price-desc") sorted.sort((a, b) => b.price - a.price || (b.popularity || 0) - (a.popularity || 0));
      else if (spec.sortBy === "rating-desc") sorted.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
      else if (spec.sortBy === "newest") sorted.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
      else sorted.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      matches = sorted;
    }

    if (qaResult) {
      return { kind: "qa", qaResult, matches, spec, rawText };
    }

    if (matches.length === 0) {
      const words = q.replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter((w) => w.length > 2 && !["the", "and", "for", "with", "what", "why", "how", "can", "you", "tell", "about", "please"].includes(w));
      const related = PRODUCTS.filter((p) =>
        words.some((w) => `${p.name} ${p.brand} ${p.category} ${p.fabric} ${p.gender}`.toLowerCase().includes(w))
      ).slice(0, 4);
      return { kind: "general-ai", matches: related, rawText, spec };
    }

    return { kind: "catalog", spec, matches, rawText };
  }

  function appendMessage(role, htmlContent) {
    if (!msgHistoryEl) return;
    const msg = document.createElement("div");
    msg.className = `pa-msg ${role === "user" ? "pa-msg-user" : "pa-msg-bot"}`;
    msg.innerHTML = htmlContent;
    msgHistoryEl.appendChild(msg);
    msgHistoryEl.scrollTop = msgHistoryEl.scrollHeight;
    return msg;
  }

  function applySpecToCatalog(spec, labelText) {
    if (!window.StyleRackFilters) return;
    window.StyleRackFilters.resetAll();
    const st = window.StyleRackFilters.state;
    st.genders = [...spec.genders];
    st.categories = [...spec.categories];
    st.brands = [...spec.brands];
    st.colors = [...spec.colors];
    st.onlyDresses = spec.onlyDresses;
    st.sortBy = spec.sortBy || "popular";
    if (spec.maxPrice !== null) {
      if (spec.maxPrice <= 500) st.pricePreset = "under-500";
      else if (spec.maxPrice <= 1000) st.pricePreset = "under-1000";
    }
    if (
      !st.genders.length &&
      !st.categories.length &&
      !st.brands.length &&
      !st.colors.length &&
      !st.onlyDresses
    ) {
      st.searchQuery = labelText;
    }
    window.StyleRackUI?.openCatalogFromExternal?.(`Assistant: ${labelText}`);
  }

  function buildProductCardsHtml(matches) {
    const preview = [];
    const seen = new Set();
    for (const m of matches) {
      if (!seen.has(m.image)) {
        preview.push(m);
        seen.add(m.image);
      }
      if (preview.length === 4) break;
    }
    if (preview.length < Math.min(4, matches.length)) {
      for (const m of matches) {
        if (!preview.includes(m)) preview.push(m);
        if (preview.length === 4) break;
      }
    }
    return `<div class="pa-rec-list">
      ${preview
        .map(
          (p) => `
        <div class="pa-rec-card">
          <img src="${p.image}" alt="${p.name}" />
          <div class="pa-rec-info">
            <div class="pa-rec-brand">${p.brand} · ${p.gender}</div>
            <div class="pa-rec-name">${p.name}</div>
            <div class="pa-rec-price">₹${p.price.toLocaleString("en-IN")} <small>${p.discountPercent ?? p.discount ?? 0}% off</small></div>
            <div class="pa-rec-actions">
              <button type="button" class="btn btn-blue btn-xs" data-pa-view="${p.id}">View &amp; 3D</button>
              <button type="button" class="btn btn-amber btn-xs" data-pa-cart="${p.id}">Add Cart</button>
            </div>
          </div>
        </div>`
        )
        .join("")}
    </div>`;
  }

  function wireBotInteractiveButtons(botMsg, spec, cleanQuery) {
    if (!botMsg) return;
    botMsg.querySelectorAll("[data-pa-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.StyleRackUI?.openProductFromExternal?.(Number(btn.dataset.paView), false);
      });
    });
    botMsg.querySelectorAll("[data-pa-cart]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.StyleRackCart?.addToCart(Number(btn.dataset.paCart));
      });
    });
    botMsg.querySelector("[data-pa-show-all]")?.addEventListener("click", () => {
      applySpecToCatalog(spec, cleanQuery);
      close();
    });
    botMsg.querySelectorAll("[data-pa-followup]").forEach((btn) => {
      btn.addEventListener("click", () => handleQuery(btn.dataset.paFollowup));
    });
  }

  function handleQuery(rawText) {
    const clean = rawText.trim();
    if (!clean) return;
    appendMessage("user", `<div class="pa-bubble">${escapeHtml(clean)}</div>`);

    const intent = parseAssistantIntent(clean);

    if (intent.kind === "greeting") {
      const botMsg = appendMessage(
        "bot",
        `<div class="pa-bubble">
          <div class="pa-ai-title">StyleRack AI Personal Assistant</div>
          <p>Ask me any fashion, dress, styling, wash-care, size, price calculation, restock, or store question — just like Google AI!</p>
          <div class="pa-followup-row">
            <button type="button" class="pa-chip" data-pa-followup="Best dress for a summer wedding?">Summer wedding tips</button>
            <button type="button" class="pa-chip" data-pa-followup="How to wash silk sarees?">Wash care guide</button>
          </div>
        </div>`
      );
      wireBotInteractiveButtons(botMsg, null, clean);
      return;
    }

    if (intent.kind === "cart") {
      const items = window.StyleRackCart?.getCartItems() || [];
      const totals = window.StyleRackCart?.calculateTotals() || { totalQty: 0, grandTotal: 0, totalSavings: 0 };
      appendMessage(
        "bot",
        `<div class="pa-bubble">
          ${
            items.length
              ? `You have <strong>${totals.totalQty} item(s)</strong> in your cart. Total payable: <strong>₹${totals.grandTotal.toLocaleString("en-IN")}</strong> (Savings: ₹${totals.totalSavings.toLocaleString("en-IN")}).`
              : `Your shopping cart is empty. Use code <strong>STYLE10</strong> for 10% off &amp; get FREE delivery above ₹999!`
          }
          <div style="margin-top:8px;">
            <button type="button" class="btn btn-amber btn-xs" id="paOpenCartBtn">Open Cart Drawer</button>
          </div>
        </div>`
      );
      msgHistoryEl?.querySelectorAll("#paOpenCartBtn").forEach((b) =>
        b.addEventListener("click", () => document.getElementById("openCartDrawerBtn")?.click())
      );
      return;
    }

    if (intent.kind === "wishlist") {
      const count = document.getElementById("wishlistCountBadge")?.textContent || "0";
      appendMessage(
        "bot",
        `<div class="pa-bubble">
          You have <strong>${count} saved item(s)</strong> in your Wishlist.
          <div style="margin-top:8px;"><button type="button" class="btn btn-blue btn-xs" id="paOpenWishBtn">Open Wishlist</button></div>
        </div>`
      );
      msgHistoryEl?.querySelectorAll("#paOpenWishBtn").forEach((b) =>
        b.addEventListener("click", () => document.getElementById("openWishlistDrawerBtn")?.click())
      );
      return;
    }

    if (intent.kind === "restock") {
      const activeAlerts = window.StyleRackRestock?.getAlerts() || [];
      const PRODUCTS = getCatalogProducts();
      const sellingFast = PRODUCTS.filter((p) => p.restockSize).slice(0, 3);
      const botMsg = appendMessage(
        "bot",
        `<div class="pa-bubble">
          <div class="pa-ai-title">Restock Alerts (${activeAlerts.length} watching)</div>
          <p>${
            activeAlerts.length
              ? `You have ${activeAlerts.length} active alert(s). Open Alerts Drawer to simulate notifications or add restocked items.`
              : `Tap <strong>Notify Me</strong> on any restocking size below:`
          }</p>
          <div class="pa-rec-list">
            ${sellingFast
              .map(
                (p) => `
              <div class="pa-rec-card">
                <img src="${p.image}" alt="${p.name}" />
                <div class="pa-rec-info">
                  <div class="pa-rec-brand">${p.brand} · Size ${p.restockSize}</div>
                  <div class="pa-rec-name">${p.name}</div>
                  <div class="pa-rec-price">₹${p.price.toLocaleString("en-IN")}</div>
                  <div class="pa-rec-actions">
                    <button type="button" class="btn btn-orange btn-xs" data-pa-notify="${p.id}" data-pa-nsize="${p.restockSize}">Notify Me</button>
                    <button type="button" class="btn btn-outline btn-xs" data-pa-open-restock="1">Alerts Drawer</button>
                  </div>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>`
      );
      botMsg.querySelectorAll("[data-pa-notify]").forEach((b) => {
        b.addEventListener("click", () => {
          window.StyleRackRestock?.subscribeAlert(Number(b.dataset.paNotify), b.dataset.paNsize);
          b.textContent = "Watching ✓";
        });
      });
      botMsg.querySelectorAll("[data-pa-open-restock]").forEach((b) => {
        b.addEventListener("click", () => document.getElementById("openRestockDrawerBtn")?.click());
      });
      return;
    }

    if (intent.kind === "qa") {
      const { qaResult, matches, spec } = intent;
      const followUpsHtml = (qaResult.followUps || []).length
        ? `<div class="pa-followup-row">${qaResult.followUps
            .map((f) => `<button type="button" class="pa-chip" data-pa-followup="${escapeHtml(f)}">${escapeHtml(f)}</button>`)
            .join("")}</div>`
        : "";
      const cardsHtml = matches.length ? buildProductCardsHtml(matches) : "";
      const viewAllBtn = matches.length
        ? `<button type="button" class="btn btn-outline btn-xs btn-full" data-pa-show-all="1" style="margin-top:8px;">Browse ${matches.length} Recommended Items &rarr;</button>`
        : "";

      const botMsg = appendMessage(
        "bot",
        `<div class="pa-bubble">
          <div class="pa-ai-title">${qaResult.title}</div>
          <div class="pa-ai-body">${qaResult.answerHtml}</div>
          ${cardsHtml}
          ${viewAllBtn}
          ${followUpsHtml}
        </div>`
      );
      wireBotInteractiveButtons(botMsg, spec, clean);
      return;
    }

    if (intent.kind === "general-ai") {
      const { matches } = intent;
      const botMsg = appendMessage(
        "bot",
        `<div class="pa-bubble">
          <div class="pa-ai-title">StyleRack AI Answer</div>
          <p>I am focused on StyleRack fashion, dresses, styling, sizing, wash-care, and store pricing (I don't browse external news websites live).</p>
          <p style="margin-top:4px;">For your question about <em>"${escapeHtml(clean)}"</em>, try asking me about outfit styling, brand comparisons, coupon math (<code>STYLE10</code>), or pick one of these popular topics:</p>
          ${matches.length ? buildProductCardsHtml(matches) : ""}
          <div class="pa-followup-row">
            <button type="button" class="pa-chip" data-pa-followup="Best dress for a summer wedding?">Summer wedding outfit</button>
            <button type="button" class="pa-chip" data-pa-followup="Compare Zara vs Biba prices">Compare Zara vs Biba</button>
            <button type="button" class="pa-chip" data-pa-followup="How many items in catalog?">Catalog summary</button>
          </div>
        </div>`
      );
      wireBotInteractiveButtons(botMsg, null, clean);
      return;
    }

    const { matches, spec } = intent;
    const summaryParts = [];
    if (spec.brands.length) summaryParts.push(spec.brands.join(", "));
    if (spec.genders.length) summaryParts.push(spec.genders.join(" & "));
    if (spec.categories.length) summaryParts.push(spec.categories.join(" & "));
    else if (spec.onlyDresses) summaryParts.push("Dresses");
    if (spec.maxPrice !== null) summaryParts.push(`under ₹${spec.maxPrice}`);

    const summaryDesc = summaryParts.length ? summaryParts.join(" · ") : clean;
    const botMsg = appendMessage(
      "bot",
      `<div class="pa-bubble">
        <div class="pa-ai-title">Found ${matches.length} Matching Styles</div>
        <p>${escapeHtml(summaryDesc)}</p>
        ${buildProductCardsHtml(matches)}
        <button type="button" class="btn btn-outline btn-xs btn-full" data-pa-show-all="1" style="margin-top:8px;">
          Show All ${matches.length} Items in Catalog &rarr;
        </button>
      </div>`
    );
    wireBotInteractiveButtons(botMsg, spec, clean);
  }

  function open() {
    const panel = document.getElementById("assistantPanel");
    if (!panel) return;
    panel.hidden = false;
    document.getElementById("paInput")?.focus();
  }

  function close() {
    const panel = document.getElementById("assistantPanel");
    if (panel) panel.hidden = true;
  }

  function toggle() {
    const panel = document.getElementById("assistantPanel");
    if (!panel) return;
    if (panel.hidden) open();
    else close();
  }

  function init() {
    if (initialized) return;
    initialized = true;
    msgHistoryEl = document.getElementById("paMessagesList");
    const chipsWrap = document.getElementById("paQuickChips");
    if (chipsWrap) {
      chipsWrap.innerHTML = QUICK_PROMPTS.map(
        (txt) => `<button type="button" class="pa-chip" data-pa-prompt="${escapeHtml(txt)}">${escapeHtml(txt)}</button>`
      ).join("");
      chipsWrap.querySelectorAll("[data-pa-prompt]").forEach((btn) => {
        btn.addEventListener("click", () => handleQuery(btn.dataset.paPrompt));
      });
    }

    document.getElementById("openAssistantBtn")?.addEventListener("click", open);
    document.getElementById("paFloatingBtn")?.addEventListener("click", toggle);
    document.getElementById("paCloseBtn")?.addEventListener("click", close);

    document.getElementById("paForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("paInput");
      if (!inp) return;
      const val = inp.value.trim();
      if (!val) return;
      inp.value = "";
      handleQuery(val);
    });
  }

  return {
    init,
    open,
    close,
    toggle,
    handleQuery,
    parseAssistantIntent
  };
})();
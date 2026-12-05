/* ==========================================================================
   StyleRack – Accurate Flipkart Search, Multi-Filter & Sort Engine
   ========================================================================== */

"use strict";

window.StyleRackFilters = (() => {
  const state = {
    searchQuery: "",
    pricePreset: "all", // all | under-500 | under-1000 | 1000-2499 | 2500-plus
    onlyDresses: false,
    genders: [],
    categories: [],
    sizes: [],
    colors: [],
    brands: [],
    minRating: 0,
    minDiscount: 0,
    sortBy: "popular" // popular | price-asc | price-desc | newest | rating-desc | brand-asc | color-asc
  };

  function normalizeToken(raw) {
    const t = raw.toLowerCase().trim();
    const map = {
      dresses: "dress",
      frocks: "frock",
      gowns: "gown",
      sundresses: "sundress",
      sarees: "saree",
      sari: "saree",
      saris: "saree",
      kurtis: "kurti",
      kurtas: "kurta",
      lehengas: "lehenga",
      anarkalis: "anarkali",
      shirts: "shirt",
      tshirts: "t-shirt",
      "t-shirts": "t-shirt",
      tees: "t-shirt",
      jackets: "jacket",
      hoodies: "hoodie",
      skirts: "skirt",
      trousers: "trouser",
      pants: "trouser",
      blazers: "blazer",
      suits: "suit",
      tops: "top",
      girls: "girl",
      boys: "boy",
      babies: "baby",
      kids: "kid",
      children: "child",
      mens: "men",
      womens: "women",
      festives: "festive",
      uniforms: "uniform",
      schools: "school"
    };
    return map[t] || t;
  }

  function matchesPricePreset(price, preset) {
    switch (preset) {
      case "under-500":
        return price <= 500;
      case "under-1000":
        return price <= 1000;
      case "1000-2499":
        return price >= 1000 && price <= 2499;
      case "2500-plus":
        return price >= 2500;
      default:
        return true;
    }
  }

  function buildSearchHaystack(p) {
    return `${p.name} ${p.alt || ""} ${p.brand} ${p.gender} ${p.category} ${p.fabric} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase();
  }

  function tokenMatchesProduct(p, rawTok, allTokens = []) {
    const tok = normalizeToken(rawTok);
    const normAll = allTokens.map(normalizeToken);
    const hay = buildSearchHaystack(p);

    if (tok === "men" || tok === "man") return p.gender === "Men";
    if (tok === "women" || tok === "woman" || tok === "ladies" || tok === "female") return p.gender === "Women";
    if (tok === "kid" || tok === "child") return p.gender === "Kids";
    if (tok === "girl") {
      return (
        p.gender === "Kids" &&
        !hay.includes("boys") &&
        (p.category === "Girls Clothing" || p.category === "Party Wear" || p.category === "Ethnic Wear" || p.category === "School Uniform" || hay.includes("girl"))
      );
    }
    if (tok === "boy") {
      return (
        p.gender === "Kids" &&
        !hay.includes("girls") &&
        (p.category === "Boys Clothing" || p.category === "School Uniform" || hay.includes("boy"))
      );
    }
    if (tok === "school" || tok === "uniform") {
      return p.category === "School Uniform" || hay.includes("school") || hay.includes("uniform");
    }
    if (tok === "dress") {
      if (normAll.includes("school") || normAll.includes("uniform")) {
        return p.category === "School Uniform" && /\b(dress|skirt|pinafore|uniform)\b/.test(hay);
      }
      return Boolean(p.isDress) || p.category === "Dresses";
    }
    if (tok === "ethnic" || tok === "traditional") {
      return (
        p.category === "Ethnic Wear" ||
        p.category === "Sarees" ||
        p.category === "Kurtis" ||
        /\b(ethnic|traditional|kurta|kurti|saree|lehenga|anarkali|salwar|sherwani|pattu)\b/.test(hay)
      );
    }
    if (tok === "shirt") {
      return (p.category === "Shirts" || p.name.toLowerCase().includes("shirt")) && p.category !== "T-shirts";
    }
    if (tok === "t-shirt") {
      return p.category === "T-shirts" || hay.includes("t-shirt") || /\btee\b/.test(hay);
    }
    return hay.includes(tok);
  }

  function scoreSearchMatch(p, tokens) {
    const nameLower = p.name.toLowerCase();
    const catLower = p.category.toLowerCase();
    const genderLower = p.gender.toLowerCase();
    const brandLower = p.brand.toLowerCase();
    let score = 0;
    tokens.forEach((rawTok) => {
      const tok = normalizeToken(rawTok);
      if (brandLower === tok || brandLower.includes(tok)) score += 8;
      if (catLower === tok || catLower.startsWith(tok)) score += 6;
      if (nameLower.includes(tok)) score += 4;
      if (genderLower === tok || (tok === "kid" && genderLower === "kids") || (tok === "child" && genderLower === "kids")) score += 3;
      if (tok === "dress" && p.category === "Dresses") score += 4;
      if (tok === "ethnic" && (p.category === "Ethnic Wear" || p.category === "Sarees")) score += 4;
    });
    return score;
  }

  function getFilteredProducts() {
    const { PRODUCTS } = window.StyleRackCatalog;
    const tokens = state.searchQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    const filtered = PRODUCTS.filter((p) => {
      if (tokens.length > 0) {
        const allMatch = tokens.every((tok) => tokenMatchesProduct(p, tok, tokens));
        if (!allMatch) return false;
      }
      if (state.onlyDresses && !p.isDress && p.category !== "Dresses") return false;
      if (!matchesPricePreset(p.price, state.pricePreset)) return false;
      if (state.genders.length && !state.genders.includes(p.gender)) return false;
      if (state.categories.length && !state.categories.includes(p.category)) return false;
      if (state.sizes.length && !p.sizes.some((s) => state.sizes.includes(s))) return false;
      if (state.colors.length && !p.colors.some((c) => state.colors.includes(c.name))) return false;
      if (state.brands.length && !state.brands.includes(p.brand)) return false;
      if (state.minRating > 0 && p.rating < state.minRating) return false;
      if (state.minDiscount > 0 && p.discountPercent < state.minDiscount) return false;
      return true;
    });

    const sorted = [...filtered];
    switch (state.sortBy) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price || b.popularity - a.popularity || a.id - b.id);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price || b.popularity - a.popularity || a.id - b.id);
        break;
      case "newest":
        sorted.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || b.popularity - a.popularity || a.id - b.id);
        break;
      case "rating-desc":
        sorted.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews || b.popularity - a.popularity || a.id - b.id);
        break;
      case "discount-desc":
        sorted.sort((a, b) => b.discountPercent - a.discountPercent || b.popularity - a.popularity || a.id - b.id);
        break;
      case "brand-asc":
        sorted.sort((a, b) => a.brand.localeCompare(b.brand, "en", { sensitivity: "base" }) || b.popularity - a.popularity || a.price - b.price || a.id - b.id);
        break;
      case "brand-desc":
        sorted.sort((a, b) => b.brand.localeCompare(a.brand, "en", { sensitivity: "base" }) || b.popularity - a.popularity || a.price - b.price || a.id - b.id);
        break;
      case "color-asc":
        sorted.sort((a, b) => (a.colors[0]?.name || "").localeCompare(b.colors[0]?.name || "", "en", { sensitivity: "base" }) || b.popularity - a.popularity || a.id - b.id);
        break;
      default:
        if (tokens.length > 0) {
          sorted.sort((a, b) => scoreSearchMatch(b, tokens) - scoreSearchMatch(a, tokens) || b.popularity - a.popularity || a.id - b.id);
        } else {
          sorted.sort((a, b) => b.popularity - a.popularity || a.id - b.id);
        }
    }
    return sorted;
  }

  function getSearchSuggestions(query) {
    const { PRODUCTS } = window.StyleRackCatalog;
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return [];

    return PRODUCTS.filter((p) => tokens.every((t) => tokenMatchesProduct(p, t, tokens)))
      .sort((a, b) => scoreSearchMatch(b, tokens) - scoreSearchMatch(a, tokens) || b.popularity - a.popularity)
      .slice(0, 7);
  }

  function getActiveTags() {
    const tags = [];
    if (state.searchQuery.trim()) tags.push({ key: "searchQuery", label: `Search: "${state.searchQuery.trim()}"` });
    if (state.onlyDresses) tags.push({ key: "onlyDresses", label: "All Dresses" });
    if (state.pricePreset !== "all") tags.push({ key: "pricePreset", label: `Price: ${state.pricePreset}` });
    state.genders.forEach((v) => tags.push({ key: "genders", val: v, label: v }));
    state.categories.forEach((v) => tags.push({ key: "categories", val: v, label: v }));
    state.sizes.forEach((v) => tags.push({ key: "sizes", val: v, label: `Size: ${v}` }));
    state.colors.forEach((v) => tags.push({ key: "colors", val: v, label: `Color: ${v}` }));
    state.brands.forEach((v) => tags.push({ key: "brands", val: v, label: v }));
    if (state.minRating > 0) tags.push({ key: "minRating", label: `${state.minRating}★ & above` });
    if (state.minDiscount > 0) tags.push({ key: "minDiscount", label: `${state.minDiscount}%+ off` });
    return tags;
  }

  function clearTag(key, val) {
    if (Array.isArray(state[key])) {
      state[key] = state[key].filter((x) => x !== val);
    } else if (key === "onlyDresses") {
      state.onlyDresses = false;
    } else if (key === "pricePreset") {
      state.pricePreset = "all";
    } else if (key === "minRating" || key === "minDiscount") {
      state[key] = 0;
    } else {
      state[key] = "";
    }
  }

  function resetAll() {
    state.searchQuery = "";
    state.pricePreset = "all";
    state.onlyDresses = false;
    state.genders = [];
    state.categories = [];
    state.sizes = [];
    state.colors = [];
    state.brands = [];
    state.minRating = 0;
    state.minDiscount = 0;
    state.sortBy = "popular";
  }

  return {
    state,
    getFilteredProducts,
    getSearchSuggestions,
    getActiveTags,
    clearTag,
    resetAll
  };
})();
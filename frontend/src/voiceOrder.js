const NUMBER_WORDS = {
  a: 1,
  an: 1,
  one: 1,
  single: 1,
  two: 2,
  to: 2,
  too: 2,
  double: 2,
  three: 3,
  triple: 3,
  four: 4,
  for: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
};

const WORD_SYNONYMS = {
  manchurian: "manchuria",
  lolipop: "lollipop",
  buter: "butter",
  crud: "curd",
  biriyani: "biryani",
  briyani: "biryani",
  hyd: "hyderabad",
  hyderabadi: "hyderabad",
  spl: "special",
  moghlai: "mughlai",
  kholapuri: "kolhapuri",
  kabaab: "kabab",
  kebab: "kabab",
  patial: "patiala",
  dhum: "dum",
  liter: "ltr",
  litre: "ltr",
  liters: "ltr",
  litres: "ltr",
  panner: "paneer",
  panir: "paneer",
  nan: "naan",
  naans: "naan",
  rotis: "roti",
  tanduri: "tandoori",
  thandur: "tandoori",
  gobhi: "gobi",
  prawn: "prawns",
  drink: "drinks",
  vegetarian: "veg",
  chilly: "chilli",
  chili: "chilli",
  pieces: "piece",
  pcs: "piece",
  pc: "piece",
};

const SCORE_NUMBER_WORDS = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
};

const PHRASE_REPLACEMENTS = [
  [/&/g, " and "],
  [/\bbuttermilk\b/g, "butter milk"],
  [/\bnon[\s-]+veg\b/g, "nonveg"],
  [/\bhot\s+and\s+sour\b/g, "hot_and_sour"],
  [/\bsixty\s+five\b/g, "65"],
  [/\bfive\s+five\s+five\b/g, "555"],
  [/\btriple\s+five\b/g, "555"],
  [/\b(\d+)\s*p\b/g, "$1 piece"],
  [/\b1\s*l\b/g, "1 ltr"],
  [/\b(please|kindly|thanks|thank\s+you|actually)\b/g, " "],
];

function normalizeText(text, { stripParen = false, convertNumberWords = false } = {}) {
  let s = String(text || "").toLowerCase();
  if (stripParen) {
    s = s.replace(/\([^)]*\)/g, " ");
  }
  for (const [pattern, replacement] of PHRASE_REPLACEMENTS) {
    s = s.replace(pattern, replacement);
  }
  s = s.replace(/[^a-z0-9_\s]/g, " ");
  const tokens = s
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const mapped = WORD_SYNONYMS[tok] || tok;
      return convertNumberWords && SCORE_NUMBER_WORDS[mapped] ? SCORE_NUMBER_WORDS[mapped] : mapped;
    });
  return {
    raw: tokens.join(" "),
    tokens,
  };
}

function editDistance(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function tokenSimilarity(a, b) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) {
    return 0.88;
  }
  const maxLen = Math.max(a.length, b.length);
  if (maxLen <= 2) return 0;
  const dist = editDistance(a, b);
  const sim = 1 - dist / maxLen;
  return sim >= 0.72 ? sim * 0.92 : 0;
}

function scoreItem(queryStr, item) {
  const q = normalizeText(queryStr, { convertNumberWords: true });
  if (!q.tokens.length) return 0;

  const fullNorm = normalizeText(item.name, { convertNumberWords: true });
  const cleanNorm = normalizeText(item.name, { stripParen: true, convertNumberWords: true });

  const candidates = [fullNorm, cleanNorm];
  let best = 0;

  for (const cand of candidates) {
    if (!cand.tokens.length) continue;
    if (q.raw === cand.raw) return 1.0;

    // Exact substring match bonus
    if (cand.raw.includes(q.raw) && q.tokens.length >= 2) {
      best = Math.max(best, 0.92 - (cand.tokens.length - q.tokens.length) * 0.04);
    }

    // Bidirectional token coverage with fuzzy token match
    let qMatched = 0;
    for (const qt of q.tokens) {
      let bestTok = 0;
      for (const ct of cand.tokens) {
        bestTok = Math.max(bestTok, tokenSimilarity(qt, ct));
      }
      qMatched += bestTok;
    }

    let cMatched = 0;
    for (const ct of cand.tokens) {
      let bestTok = 0;
      for (const qt of q.tokens) {
        bestTok = Math.max(bestTok, tokenSimilarity(ct, qt));
      }
      cMatched += bestTok;
    }

    const precision = qMatched / q.tokens.length;
    const recall = cMatched / cand.tokens.length;

    // Strong penalty if query has unmatched extra/conflicting words
    const score = precision * 0.62 + recall * 0.38;
    best = Math.max(best, score);
  }

  return best;
}

function findBestMatches(queryStr, items) {
  const scored = items
    .map((item) => ({ item, score: scoreItem(queryStr, item) }))
    .filter((entry) => entry.score >= 0.45)
    .sort((a, b) => b.score - a.score);

  return scored;
}

function stripLeadingCommand(segment) {
  let s = segment.trim();
  let action = "add";

  const removeRegex = /^(?:please\s+)?(?:remove|delete|cancel|minus|reduce|drop)\s+/i;
  const addRegex = /^(?:please\s+)?(?:add|select|give\s+me|get\s+me|i\s+want|order|put|one\s+more)\s+/i;

  if (removeRegex.test(s)) {
    action = "remove";
    s = s.replace(removeRegex, "").trim();
  } else if (/^one\s+more\s+/i.test(s)) {
    action = "add";
    s = s.replace(/^one\s+more\s+/i, "").trim();
    return { action, text: s, forcedQty: 1 };
  } else if (addRegex.test(s)) {
    s = s.replace(addRegex, "").trim();
  }

  return { action, text: s, forcedQty: null };
}

function extractQuantityAndQuery(text, items) {
  const trimmed = text.trim();
  if (!trimmed) return { quantity: 1, query: "", matches: [] };

  // Check if the full phrase itself is an exact/near-exact item name (e.g., "1 piece mandi")
  const directMatches = findBestMatches(trimmed, items);
  const leadingMatch = trimmed.match(/^(\d+|[a-z]+)\s+(?:plates?|pcs?|pieces?|nos?|bottles?)?\s*(.+)$/i);

  if (leadingMatch) {
    const rawNum = leadingMatch[1].toLowerCase();
    const parsedQty = /^\d+$/.test(rawNum) ? Number(rawNum) : NUMBER_WORDS[rawNum];
    const remainder = leadingMatch[2].trim();

    if (parsedQty && parsedQty > 0 && parsedQty <= 99 && remainder) {
      const remainderMatches = findBestMatches(remainder, items);
      const directTop = directMatches[0]?.score || 0;
      const remTop = remainderMatches[0]?.score || 0;

      // Prefer direct match only if it's clearly better (e.g. "1 piece mandi" -> "1 Piece Mandi")
      if (directTop >= 0.92 && directTop > remTop + 0.08) {
        return { quantity: 1, query: trimmed, matches: directMatches };
      }

      if (remTop >= 0.52) {
        return { quantity: parsedQty, query: remainder, matches: remainderMatches };
      }
    }
  }

  // Handle trailing quantity like "butter naan x2" or "butter naan 2 plates"
  const trailingMatch = trimmed.match(/^(.+?)\s+(?:x\s*(\d+)|(\d+)\s*(?:plates?|pcs?|pieces?|nos?))$/i);
  if (trailingMatch) {
    const body = trailingMatch[1].trim();
    const qty = Number(trailingMatch[2] || trailingMatch[3]);
    if (qty > 0 && qty <= 99) {
      const bodyMatches = findBestMatches(body, items);
      if ((bodyMatches[0]?.score || 0) >= 0.52) {
        return { quantity: qty, query: body, matches: bodyMatches };
      }
    }
  }

  return { quantity: 1, query: trimmed, matches: directMatches };
}

function splitSegments(transcript) {
  // Preserve "hot and sour" before splitting on "and"
  const protectedText = String(transcript || "")
    .replace(/\bhot\s+and\s+sour\b/gi, "hot_and_sour");

  return protectedText
    .split(/(?:\s*[,;]\s*|\s+\band\b\s+|\s+\bplus\b\s+|\s+\bthen\b\s+)/i)
    .map((s) => s.replace(/hot_and_sour/g, "hot and sour").trim())
    .filter(Boolean);
}

/**
 * Parse a spoken order transcript into cart operations and menu suggestions.
 * @param {string} transcript
 * @param {Array<{id:number, name:string, price:number, category_name?:string}>} items
 * @param {Array<{id:number, name:string}>} categories
 */
export function parseVoiceCommand(transcript, items = [], categories = []) {
  const raw = String(transcript || "").trim();
  if (!raw) {
    return { type: "empty", actions: [], suggestions: [], unmatched: [] };
  }

  const lower = raw.toLowerCase();

  // Global bill/cart reset commands
  if (/^(?:please\s+)?(?:clear|reset|empty)\s+(?:the\s+)?(?:cart|bill|order|all|items)$/i.test(lower)) {
    return { type: "clear", actions: [{ action: "clear" }], suggestions: [], unmatched: [] };
  }

  // Category / search filter commands
  const showMatch = raw.match(/^(?:show|filter|open|search)\s+(?:for\s+)?(.+)$/i);
  if (showMatch) {
    const target = showMatch[1].trim();
    if (/^(?:all|all\s+items|everything|menu)$/i.test(target)) {
      return { type: "filter", category: "All", search: "", actions: [], suggestions: [], unmatched: [] };
    }
    const catNorm = normalizeText(target).raw;
    const matchedCat = categories.find((c) => {
      const cn = normalizeText(c.name).raw;
      return cn === catNorm || cn.includes(catNorm) || catNorm.includes(cn);
    });
    if (matchedCat) {
      return { type: "filter", category: matchedCat.name, search: "", actions: [], suggestions: [], unmatched: [] };
    }
  }

  const segments = splitSegments(raw);
  const actions = [];
  const suggestions = [];
  const unmatched = [];

  for (const segment of segments) {
    const { action, text, forcedQty } = stripLeadingCommand(segment);
    if (!text) continue;

    const { quantity, query, matches } = extractQuantityAndQuery(text, items);
    const finalQty = forcedQty || quantity;
    const top = matches[0];
    const second = matches[1];

    if (!top || top.score < 0.56) {
      unmatched.push(segment);
      if (matches.length) {
        for (const m of matches.slice(0, 3)) {
          if (!suggestions.some((s) => s.id === m.item.id)) {
            suggestions.push(m.item);
          }
        }
      }
      continue;
    }

    // If top two matches are very close and confidence isn't decisive, offer suggestions too
    const isAmbiguous = top.score < 0.85 && second && top.score - second.score < 0.06;
    if (isAmbiguous) {
      for (const m of matches.slice(0, 3)) {
        if (!suggestions.some((s) => s.id === m.item.id)) {
          suggestions.push(m.item);
        }
      }
    }

    actions.push({
      action,
      item: top.item,
      quantity: finalQty,
      confidence: top.score,
      query,
    });
  }

  return {
    type: "order",
    actions,
    suggestions,
    unmatched,
  };
}

// engine.js — Rule-based engine, hoan toan tinh toan cuc bo tu du lieu duoc nap qua /api/data
// Khong goi AI / API suy luan nao. Moi ket qua deu duoc tinh boi cac ham thuan JS ben duoi.

const SkinCheckEngine = (function () {
  let DB = [];
  let SCORING_RULES = {};
  let INTERACTION_RULES = [];
  let fuse = null;

  const CONTROVERSIAL_KEYWORDS = ["Paraben", "Alcohol Denat.", "Parfum", "Fragrance", "Tea Tree Oil", "DMDM Hydantoin", "Methylisothiazolinone"];

  const BENEFIT_GROUPS = {
    "Làm sáng": ["Làm sáng da"],
    "Phục hồi": ["Phục hồi hàng rào bảo vệ da"],
    "Trị mụn": ["Trị mụn"],
    "Chống lão hóa": ["Chống lão hóa"],
    "Dưỡng ẩm": ["Dưỡng ẩm"],
    "Kiểm soát dầu": ["Giảm tiết dầu"],
  };

  function setData({ ingredients, scoringRules, interactionRules }) {
    DB = ingredients || [];
    SCORING_RULES = {};
    (scoringRules || []).forEach((r) => (SCORING_RULES[r.ingredient] = r));
    INTERACTION_RULES = interactionRules || [];
    fuse = new Fuse(DB, { keys: ["inci", "common_name", "aliases"], threshold: 0.34, ignoreLocation: true });
  }

  function normalizeToken(t) {
    return t
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s\-]/g, "")
      .trim();
  }

  function parseIngredientList(raw) {
    return raw
      .split(/[,•\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => s.replace(/\(.*?\)/g, "").trim())
      .filter(Boolean);
  }

  function matchIngredient(name) {
    const clean = name.trim();
    const lower = normalizeToken(clean);
    let direct = DB.find(
      (d) => normalizeToken(d.inci) === lower || (d.aliases || []).some((a) => normalizeToken(a) === lower)
    );
    if (direct) return { matched: true, entry: direct, confidence: 1 };
    if (fuse) {
      const res = fuse.search(clean);
      if (res.length > 0 && res[0].score <= 0.4) {
        return { matched: true, entry: res[0].item, confidence: 1 - res[0].score };
      }
    }
    return { matched: false, entry: null, confidence: 0 };
  }

  function estimateConcentration(idx, total, entry) {
    const isBase = entry && normalizeToken(entry.inci) === "aqua";
    const isLowDoseCategory =
      entry && ["Hương liệu", "Chất bảo quản", "Chất tạo màu", "Điều chỉnh pH", "Chelating Agent"].includes(entry.category);
    if (isLowDoseCategory) {
      return { tier: "Thấp", range: "<1%", note: "Có thể dưới 1%", confidence: "Cao", barPct: 8 };
    }
    if (idx === 0) {
      return isBase
        ? { tier: "Rất cao", range: ">40%", note: "Thành phần nền", confidence: "Cao", barPct: 100 }
        : { tier: "Rất cao", range: "20–40%", note: "Thành phần chủ đạo", confidence: "Trung bình", barPct: 90 };
    }
    if (idx >= 1 && idx <= 4) {
      return { tier: "Cao", range: "5–15%", note: "Hoạt chất / thành phần chính", confidence: "Trung bình", barPct: 65 };
    }
    if (idx >= 5 && idx <= 9) {
      return { tier: "Trung bình", range: "1–5%", note: "Hoạt chất hỗ trợ", confidence: "Trung bình", barPct: 38 };
    }
    return { tier: "Thấp", range: "<1%", note: "Có thể dưới 1%", confidence: "Thấp", barPct: 12 };
  }

  function roleTag(entry, conc) {
    if (!entry) return { icon: "❓", label: "Chưa xác định", cls: "badge-caution" };
    if (entry.category === "Hoạt chất" && (conc.tier === "Rất cao" || conc.tier === "Cao"))
      return { icon: "🔥", label: "Hoạt chất chính", cls: "badge-active" };
    if (entry.category === "Hoạt chất") return { icon: "⭐", label: "Hoạt chất hỗ trợ", cls: "badge-support" };
    if (["Dung môi", "Chất dưỡng ẩm", "Chất làm mềm", "Chất nhũ hóa", "Chất tạo kết cấu"].includes(entry.category) && conc.tier !== "Thấp")
      return { icon: "💧", label: "Thành phần nền", cls: "badge-base" };
    if (conc.tier === "Thấp") return { icon: "⚠", label: "Hàm lượng thấp", cls: "badge-caution" };
    return { icon: "💧", label: entry.category, cls: "badge-base" };
  }

  function computeBenefitScores(matched) {
    const out = {};
    for (const [benefit, funcs] of Object.entries(BENEFIT_GROUPS)) {
      let pts = 0;
      matched.forEach((m) => {
        if (!m.entry) return;
        const hit = m.entry.functions.some((f) => funcs.includes(f));
        if (hit) {
          const strength = m.entry.evidence === "Strong" ? 22 : m.entry.evidence === "Moderate" ? 14 : 8;
          const posBoost = m.concentration.tier === "Rất cao" || m.concentration.tier === "Cao" ? 1.15 : 1;
          pts += strength * posBoost;
        }
      });
      out[benefit] = Math.max(0, Math.min(100, Math.round(pts)));
    }
    return out;
  }

  function computeSkinTypeStars(matched) {
    const TYPES = ["Da dầu", "Da khô", "Da hỗn hợp", "Da mụn", "Da nhạy cảm"];
    const out = {};
    TYPES.forEach((type) => {
      let score = 3.0;
      matched.forEach((m) => {
        if (!m.entry) return;
        const suits = m.entry.skin_types.includes(type);
        if (suits) score += 0.18;
        else score -= 0.05;
        score -= (m.entry.irritation / 10) * 0.15;
        if (type === "Da mụn") score -= (m.entry.comedogenic / 5) * 0.2;
        if (type === "Da nhạy cảm") score -= (m.entry.irritation / 10) * 0.15;
      });
      score = Math.max(0, Math.min(5, score));
      out[type] = Math.round(score * 2) / 2;
    });
    return out;
  }

  function computeScore(matched) {
    const present = matched.filter((m) => m.entry);
    const breakdown = [];
    let activeEff = 0,
      safety = 0,
      irritationDed = 0,
      suitability = 0,
      controversial = 10;

    const actives = present.filter((m) => m.entry.category === "Hoạt chất");
    actives.forEach((m) => {
      activeEff += m.entry.evidence === "Strong" ? 7 : m.entry.evidence === "Moderate" ? 4 : 2;
    });
    activeEff = Math.min(40, activeEff);
    if (activeEff > 0) breakdown.push({ label: "Hiệu quả hoạt chất", delta: Math.round(activeEff) });

    if (present.length) {
      const safetyMap = { High: 25, Medium: 15, Low: 5 };
      const avg = present.reduce((s, m) => s + (safetyMap[m.entry.safety] ?? 15), 0) / present.length;
      safety = Math.min(25, Math.round(avg * 0.8));
    }
    breakdown.push({ label: "Độ an toàn tổng thể", delta: safety });

    if (present.length) {
      const avgIrr = present.reduce((s, m) => s + m.entry.irritation, 0) / present.length;
      irritationDed = Math.round((avgIrr / 10) * 15);
    }
    if (irritationDed > 0) breakdown.push({ label: "Khả năng gây kích ứng", delta: -irritationDed });

    if (present.length) {
      const avgBreadth = present.reduce((s, m) => s + m.entry.skin_types.length, 0) / present.length;
      suitability = Math.round((avgBreadth / 6) * 10);
    }
    if (suitability > 0) breakdown.push({ label: "Độ phù hợp nhiều loại da", delta: suitability });

    present.forEach((m) => {
      if (CONTROVERSIAL_KEYWORDS.some((k) => m.entry.inci.includes(k))) {
        const rule = SCORING_RULES[m.entry.inci];
        const ded = rule ? Math.abs(Math.min(0, rule.score)) + 1 : 2;
        controversial -= ded;
      }
    });
    controversial = Math.max(-10, controversial);
    breakdown.push({ label: "Thành phần gây tranh cãi", delta: controversial });

    let total = activeEff + safety - irritationDed + suitability + controversial;
    total = Math.max(0, Math.min(100, Math.round(total)));

    return { total, breakdown };
  }

  function gradeFor(total) {
    if (total >= 85) return { label: "Rất tốt", color: "var(--primary)" };
    if (total >= 70) return { label: "Tốt", color: "var(--primary)" };
    if (total >= 50) return { label: "Trung bình", color: "var(--amber)" };
    return { label: "Cần cân nhắc", color: "var(--rose)" };
  }

  function analyze(rawList) {
    const tokens = parseIngredientList(rawList);
    const matched = tokens.map((t, idx) => {
      const m = matchIngredient(t);
      const conc = m.matched ? estimateConcentration(idx, tokens.length, m.entry) : null;
      return { raw: t, entry: m.entry, matched: m.matched, index: idx, concentration: conc };
    });
    return {
      matched,
      total: tokens.length,
      score: computeScore(matched),
      benefits: computeBenefitScores(matched.filter((m) => m.matched)),
      skinTypeStars: computeSkinTypeStars(matched.filter((m) => m.matched)),
      interactions: INTERACTION_RULES.filter((r) =>
        r.ingredients.every((ing) => matched.some((m) => m.entry && m.entry.inci === ing))
      ),
      scoringRules: SCORING_RULES,
    };
  }

  return { setData, analyze, gradeFor, roleTag };
})();

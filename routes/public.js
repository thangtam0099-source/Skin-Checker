// routes/public.js — Trang phan tich cong khai (khong can dang nhap)
const express = require("express");
const router = express.Router();
const db = require("../db");

function parseIngredientRow(row) {
  return {
    id: row.id,
    inci: row.inci,
    common_name: row.common_name,
    category: row.category,
    functions: JSON.parse(row.functions || "[]"),
    skin_types: JSON.parse(row.skin_types || "[]"),
    comedogenic: row.comedogenic,
    irritation: row.irritation,
    pregnancy: row.pregnancy,
    safety: row.safety,
    evidence: row.evidence,
    description: row.description,
    references: JSON.parse(row["references"] || "[]"),
    aliases: JSON.parse(row.aliases || "[]"),
  };
}

function parseRuleRow(row) {
  return {
    ingredient: row.ingredient,
    score: row.score,
    reason: row.reason,
    category: row.category,
    level: row.level,
    references: JSON.parse(row["references"] || "[]"),
  };
}

function parseInteractionRow(row) {
  return { ingredients: JSON.parse(row.ingredients || "[]"), message: row.message };
}

router.get("/", (req, res) => {
  const ingredientCount = db.prepare("SELECT COUNT(*) AS c FROM ingredients").get().c;
  res.render("index", { ingredientCount });
});

// Du lieu cho engine phia client (database, rule engine, tuong tac)
router.get("/api/data", (req, res) => {
  const ingredients = db.prepare("SELECT * FROM ingredients ORDER BY inci").all().map(parseIngredientRow);
  const scoringRules = db.prepare("SELECT * FROM scoring_rules").all().map(parseRuleRow);
  const interactionRules = db.prepare("SELECT * FROM interaction_rules").all().map(parseInteractionRow);
  res.json({ ingredients, scoringRules, interactionRules });
});

// Tra cuu san pham theo ten (fuzzy don gian, khop chuoi con)
router.get("/api/products/search", (req, res) => {
  const q = (req.query.q || "").trim().toLowerCase();
  if (!q) return res.json({ found: false });
  const products = db.prepare("SELECT * FROM products").all();
  const match = products.find(
    (p) => p.name.toLowerCase().includes(q) || q.includes(p.name.toLowerCase())
  );
  if (!match) return res.json({ found: false });
  res.json({ found: true, product: { name: match.name, ingredients_text: match.ingredients_text } });
});

module.exports = router;

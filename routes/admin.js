// routes/admin.js — Khu vuc quan tri: dang nhap + CRUD du lieu
const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const db = require("../db");
const { requireAdmin } = require("../middleware/auth");

const splitList = (s) =>
  (s || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

/* ---------------- Auth ---------------- */
router.get("/login", (req, res) => {
  if (req.session.adminUser) return res.redirect("/admin");
  res.render("admin/login", { error: null });
});

router.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare("SELECT * FROM admin_users WHERE username = ?").get(username);
  if (!user || !bcrypt.compareSync(password || "", user.password_hash)) {
    return res.render("admin/login", { error: "Sai tên đăng nhập hoặc mật khẩu." });
  }
  req.session.adminUser = { id: user.id, username: user.username, role: user.role };
  res.redirect("/admin");
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/admin/login"));
});

router.get("/change-password", requireAdmin, (req, res) => {
  res.render("admin/change-password", { error: null, success: null });
});

router.post("/change-password", requireAdmin, (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  const user = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(req.session.adminUser.id);
  if (!bcrypt.compareSync(currentPassword || "", user.password_hash)) {
    return res.render("admin/change-password", { error: "Mật khẩu hiện tại không đúng.", success: null });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.render("admin/change-password", { error: "Mật khẩu mới cần ít nhất 6 ký tự.", success: null });
  }
  if (newPassword !== confirmPassword) {
    return res.render("admin/change-password", { error: "Xác nhận mật khẩu không khớp.", success: null });
  }
  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?").run(hash, user.id);
  res.render("admin/change-password", { error: null, success: "Đổi mật khẩu thành công." });
});

/* ---------------- Dashboard ---------------- */
router.get("/", requireAdmin, (req, res) => {
  const counts = {
    ingredients: db.prepare("SELECT COUNT(*) AS c FROM ingredients").get().c,
    products: db.prepare("SELECT COUNT(*) AS c FROM products").get().c,
    rules: db.prepare("SELECT COUNT(*) AS c FROM scoring_rules").get().c,
    interactions: db.prepare("SELECT COUNT(*) AS c FROM interaction_rules").get().c,
  };
  res.render("admin/dashboard", { counts, adminUser: req.session.adminUser });
});

/* ---------------- Ingredients CRUD ---------------- */
router.get("/ingredients", requireAdmin, (req, res) => {
  const q = (req.query.q || "").trim();
  let rows;
  if (q) {
    rows = db
      .prepare("SELECT * FROM ingredients WHERE inci LIKE ? OR common_name LIKE ? ORDER BY inci")
      .all(`%${q}%`, `%${q}%`);
  } else {
    rows = db.prepare("SELECT * FROM ingredients ORDER BY inci").all();
  }
  res.render("admin/ingredients", { rows, q, adminUser: req.session.adminUser });
});

router.get("/ingredients/new", requireAdmin, (req, res) => {
  res.render("admin/ingredient-form", { item: null, adminUser: req.session.adminUser });
});

router.get("/ingredients/:id/edit", requireAdmin, (req, res) => {
  const row = db.prepare("SELECT * FROM ingredients WHERE id = ?").get(req.params.id);
  if (!row) return res.redirect("/admin/ingredients");
  const item = {
    ...row,
    functions: JSON.parse(row.functions || "[]").join(", "),
    skin_types: JSON.parse(row.skin_types || "[]").join(", "),
    references: JSON.parse(row["references"] || "[]").join(", "),
    aliases: JSON.parse(row.aliases || "[]").join(", "),
  };
  res.render("admin/ingredient-form", { item, adminUser: req.session.adminUser });
});

function ingredientFromBody(body) {
  return {
    inci: body.inci.trim(),
    common_name: body.common_name || "",
    category: body.category || "",
    functions: JSON.stringify(splitList(body.functions)),
    skin_types: JSON.stringify(splitList(body.skin_types)),
    comedogenic: parseInt(body.comedogenic || "0", 10),
    irritation: parseInt(body.irritation || "0", 10),
    pregnancy: body.pregnancy || "Chưa đủ dữ liệu",
    safety: body.safety || "Medium",
    evidence: body.evidence || "Limited",
    description: body.description || "",
    references: JSON.stringify(splitList(body.references)),
    aliases: JSON.stringify(splitList(body.aliases)),
  };
}

router.post("/ingredients", requireAdmin, (req, res) => {
  const d = ingredientFromBody(req.body);
  try {
    db.prepare(
      `INSERT INTO ingredients (inci, common_name, category, functions, skin_types, comedogenic, irritation, pregnancy, safety, evidence, description, "references", aliases, updated_at)
       VALUES (@inci, @common_name, @category, @functions, @skin_types, @comedogenic, @irritation, @pregnancy, @safety, @evidence, @description, @references, @aliases, datetime('now'))`
    ).run(d);
    res.redirect("/admin/ingredients");
  } catch (err) {
    res.render("admin/ingredient-form", { item: req.body, adminUser: req.session.adminUser, error: "Không thể lưu (có thể INCI đã tồn tại): " + err.message });
  }
});

router.post("/ingredients/:id", requireAdmin, (req, res) => {
  const d = ingredientFromBody(req.body);
  try {
    db.prepare(
      `UPDATE ingredients SET inci=@inci, common_name=@common_name, category=@category, functions=@functions,
       skin_types=@skin_types, comedogenic=@comedogenic, irritation=@irritation, pregnancy=@pregnancy,
       safety=@safety, evidence=@evidence, description=@description, "references"=@references, aliases=@aliases,
       updated_at=datetime('now') WHERE id=@id`
    ).run({ ...d, id: req.params.id });
    res.redirect("/admin/ingredients");
  } catch (err) {
    res.render("admin/ingredient-form", { item: { ...req.body, id: req.params.id }, adminUser: req.session.adminUser, error: "Không thể lưu: " + err.message });
  }
});

router.post("/ingredients/:id/delete", requireAdmin, (req, res) => {
  db.prepare("DELETE FROM ingredients WHERE id = ?").run(req.params.id);
  res.redirect("/admin/ingredients");
});

/* ---------------- Products CRUD ---------------- */
router.get("/products", requireAdmin, (req, res) => {
  const rows = db.prepare("SELECT * FROM products ORDER BY name").all();
  res.render("admin/products", { rows, adminUser: req.session.adminUser });
});

router.get("/products/new", requireAdmin, (req, res) => {
  res.render("admin/product-form", { item: null, adminUser: req.session.adminUser });
});

router.get("/products/:id/edit", requireAdmin, (req, res) => {
  const item = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!item) return res.redirect("/admin/products");
  res.render("admin/product-form", { item, adminUser: req.session.adminUser });
});

router.post("/products", requireAdmin, (req, res) => {
  db.prepare("INSERT INTO products (name, ingredients_text) VALUES (?, ?)").run(req.body.name, req.body.ingredients_text);
  res.redirect("/admin/products");
});

router.post("/products/:id", requireAdmin, (req, res) => {
  db.prepare("UPDATE products SET name=?, ingredients_text=?, updated_at=datetime('now') WHERE id=?").run(
    req.body.name,
    req.body.ingredients_text,
    req.params.id
  );
  res.redirect("/admin/products");
});

router.post("/products/:id/delete", requireAdmin, (req, res) => {
  db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  res.redirect("/admin/products");
});

/* ---------------- Scoring rules CRUD ---------------- */
router.get("/rules", requireAdmin, (req, res) => {
  const rows = db.prepare("SELECT * FROM scoring_rules ORDER BY score DESC").all();
  res.render("admin/rules", { rows, adminUser: req.session.adminUser });
});

router.get("/rules/new", requireAdmin, (req, res) => {
  res.render("admin/rule-form", { item: null, adminUser: req.session.adminUser });
});

router.get("/rules/:id/edit", requireAdmin, (req, res) => {
  const row = db.prepare("SELECT * FROM scoring_rules WHERE id = ?").get(req.params.id);
  if (!row) return res.redirect("/admin/rules");
  const item = { ...row, references: JSON.parse(row["references"] || "[]").join(", ") };
  res.render("admin/rule-form", { item, adminUser: req.session.adminUser });
});

router.post("/rules", requireAdmin, (req, res) => {
  const b = req.body;
  db.prepare(
    `INSERT INTO scoring_rules (ingredient, score, reason, category, level, "references") VALUES (?, ?, ?, ?, ?, ?)`
  ).run(b.ingredient.trim(), parseInt(b.score || "0", 10), b.reason || "", b.category || "", b.level || "Trung bình", JSON.stringify(splitList(b.references)));
  res.redirect("/admin/rules");
});

router.post("/rules/:id", requireAdmin, (req, res) => {
  const b = req.body;
  db.prepare(
    `UPDATE scoring_rules SET ingredient=?, score=?, reason=?, category=?, level=?, "references"=?, updated_at=datetime('now') WHERE id=?`
  ).run(b.ingredient.trim(), parseInt(b.score || "0", 10), b.reason || "", b.category || "", b.level || "Trung bình", JSON.stringify(splitList(b.references)), req.params.id);
  res.redirect("/admin/rules");
});

router.post("/rules/:id/delete", requireAdmin, (req, res) => {
  db.prepare("DELETE FROM scoring_rules WHERE id = ?").run(req.params.id);
  res.redirect("/admin/rules");
});

/* ---------------- Interaction rules CRUD ---------------- */
router.get("/interactions", requireAdmin, (req, res) => {
  const rows = db.prepare("SELECT * FROM interaction_rules ORDER BY id DESC").all().map((r) => ({
    ...r,
    ingredients: JSON.parse(r.ingredients || "[]"),
  }));
  res.render("admin/interactions", { rows, adminUser: req.session.adminUser });
});

router.post("/interactions", requireAdmin, (req, res) => {
  const ingredients = splitList(req.body.ingredients);
  db.prepare("INSERT INTO interaction_rules (ingredients, message) VALUES (?, ?)").run(
    JSON.stringify(ingredients),
    req.body.message
  );
  res.redirect("/admin/interactions");
});

router.post("/interactions/:id/delete", requireAdmin, (req, res) => {
  db.prepare("DELETE FROM interaction_rules WHERE id = ?").run(req.params.id);
  res.redirect("/admin/interactions");
});

module.exports = router;

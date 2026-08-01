// middleware/auth.js — Bao ve cac route /admin/*
function requireAdmin(req, res, next) {
  if (req.session && req.session.adminUser) {
    return next();
  }
  return res.redirect("/admin/login");
}

module.exports = { requireAdmin };

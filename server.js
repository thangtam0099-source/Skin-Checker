// server.js — Diem khoi chay ung dung SkinCheck
const express = require("express");
const session = require("express-session");
const path = require("path");

const publicRoutes = require("./routes/public");
const adminRoutes = require("./routes/admin");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "skincheck-doi-secret-nay-khi-trien-khai-that",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 8 }, // 8 gio
  })
);

app.use("/", publicRoutes);
app.use("/admin", adminRoutes);

app.use((req, res) => {
  res.status(404).send("Không tìm thấy trang.");
});

app.listen(PORT, () => {
  console.log(`SkinCheck dang chay tai http://localhost:${PORT}`);
  console.log(`Trang quan tri: http://localhost:${PORT}/admin/login`);
});

// app.js — Wiring giao dien: tabs, OCR, goi engine va render ket qua
let ringChart = null;
let dataReady = false;

async function loadData() {
  const res = await fetch("/api/data");
  const data = await res.json();
  SkinCheckEngine.setData(data);
  dataReady = true;
}
loadData();

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
  });
});

async function ensureData() {
  if (!dataReady) await loadData();
}

document.getElementById("analyzeBtn").addEventListener("click", async () => {
  await ensureData();
  const val = document.getElementById("ingredientInput").value.trim();
  if (!val) {
    alert("Vui lòng nhập danh sách thành phần.");
    return;
  }
  render(SkinCheckEngine.analyze(val));
});

document.getElementById("analyzeNameBtn").addEventListener("click", async () => {
  const q = document.getElementById("productNameInput").value.trim();
  if (!q) {
    alert("Vui lòng nhập tên sản phẩm.");
    return;
  }
  const res = await fetch("/api/products/search?q=" + encodeURIComponent(q));
  const data = await res.json();
  if (!data.found) {
    alert("Không tìm thấy sản phẩm này trong dữ liệu. Vui lòng dán trực tiếp danh sách thành phần ở tab 'Dán danh sách', hoặc nhờ quản trị viên thêm sản phẩm này vào hệ thống.");
    return;
  }
  await ensureData();
  render(SkinCheckEngine.analyze(data.product.ingredients_text));
});

/* ---------------- OCR ---------------- */
const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.style.borderColor = "var(--primary)";
});
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  if (e.dataTransfer.files.length) handleImageFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener("change", (e) => {
  if (e.target.files.length) handleImageFile(e.target.files[0]);
});

function handleImageFile(file) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = document.getElementById("preview-img");
    img.src = ev.target.result;
    img.style.display = "block";
    runOCR(ev.target.result);
  };
  reader.readAsDataURL(file);
}

async function runOCR(dataUrl) {
  const statusEl = document.getElementById("ocrStatus");
  const trackEl = document.getElementById("ocrProgressTrack");
  const fillEl = document.getElementById("ocrProgressFill");
  trackEl.classList.remove("hidden");
  statusEl.textContent = "Đang nhận diện văn bản (chạy cục bộ, không tải lên máy chủ)...";
  try {
    const result = await Tesseract.recognize(dataUrl, "eng", {
      logger: (m) => {
        if (m.status === "recognizing text") {
          const pct = Math.round(m.progress * 100);
          fillEl.style.width = pct + "%";
          statusEl.textContent = `Đang nhận diện... ${pct}%`;
        }
      },
    });
    let text = result.data.text.replace(/[^a-zA-Z0-9,.\-\s]/g, " ").replace(/\s+/g, " ").trim();
    document.getElementById("ocrResultText").style.display = "block";
    document.getElementById("ocrResultText").value = text;
    document.getElementById("analyzeOcrBtn").classList.remove("hidden");
    statusEl.textContent = "Nhận diện hoàn tất. Hãy kiểm tra và chỉnh sửa văn bản nếu cần trước khi phân tích.";
  } catch (err) {
    statusEl.textContent = "Có lỗi khi chạy OCR: " + err.message;
  }
}

document.getElementById("analyzeOcrBtn").addEventListener("click", async () => {
  await ensureData();
  const val = document.getElementById("ocrResultText").value.trim();
  if (!val) {
    alert("Không có văn bản để phân tích.");
    return;
  }
  render(SkinCheckEngine.analyze(val));
});

/* ---------------- Theme ---------------- */
const themeBtn = document.getElementById("themeToggle");
themeBtn.addEventListener("click", () => {
  const cur = document.body.getAttribute("data-theme");
  const next = cur === "dark" ? "light" : "dark";
  document.body.setAttribute("data-theme", next);
  themeBtn.textContent = next === "dark" ? "☀️ Chế độ sáng" : "🌙 Chế độ tối";
});

/* ---------------- Render ---------------- */
function render(result) {
  const { matched, total, score: scoreData, benefits, skinTypeStars, interactions, scoringRules } = result;
  document.getElementById("results").style.display = "block";
  const present = matched.filter((m) => m.matched);
  const unmatched = matched.filter((m) => !m.matched);

  document.getElementById("scoreVal").textContent = scoreData.total;
  const grade = SkinCheckEngine.gradeFor(scoreData.total);
  const badgeEl = document.getElementById("gradeBadge");
  badgeEl.textContent = grade.label;
  badgeEl.style.background = grade.color;
  badgeEl.style.color = "#fff";

  const bkList = document.getElementById("breakdownList");
  bkList.innerHTML =
    scoreData.breakdown
      .map(
        (b) =>
          `<div class="breakdown-row"><span>${b.label}</span><span class="delta ${b.delta >= 0 ? "pos" : "neg"}">${b.delta >= 0 ? "+" : ""}${b.delta}</span></div>`
      )
      .join("") +
    `<div class="breakdown-row" style="border-top:2px solid var(--line);margin-top:6px;padding-top:12px;"><b>Tổng điểm</b><span class="delta ${scoreData.total >= 50 ? "pos" : "neg"}">${scoreData.total} / 100</span></div>`;

  if (ringChart) ringChart.destroy();
  ringChart = new Chart(document.getElementById("scoreRing"), {
    type: "doughnut",
    data: {
      datasets: [
        {
          data: [scoreData.total, 100 - scoreData.total],
          backgroundColor: [grade.color, getComputedStyle(document.body).getPropertyValue("--mono-bg")],
          borderWidth: 0,
        },
      ],
    },
    options: { cutout: "78%", plugins: { legend: { display: false }, tooltip: { enabled: false } }, animation: { duration: 600 } },
  });

  const colors = ["#3B6255", "#C97A3F", "#B0526A", "#5B7A97", "#8A8B4E", "#7A5B97"];
  const benefitBars = document.getElementById("benefitBars");
  const entries = Object.entries(benefits).sort((a, b) => b[1] - a[1]);
  if (entries.every((e) => e[1] === 0)) {
    benefitBars.innerHTML = `<div class="empty-note">Không đủ dữ liệu để tổng hợp công dụng — hãy kiểm tra lại danh sách thành phần.</div>`;
  } else {
    benefitBars.innerHTML = entries
      .map(
        ([name, val], i) =>
          `<div class="benefit-row"><div class="benefit-label"><span>${name}</span><span>${val}%</span></div><div class="benefit-track"><div class="benefit-fill" style="width:${val}%;background:${colors[i % colors.length]}"></div></div></div>`
      )
      .join("");
  }
  document.getElementById("activeCountBadge").textContent = `${present.filter((m) => m.entry.category === "Hoạt chất").length} hoạt chất`;

  const skinCard = document.getElementById("skinTypeCard");
  skinCard.innerHTML = Object.entries(skinTypeStars)
    .map(([type, val]) => {
      const full = Math.floor(val),
        half = val % 1 !== 0;
      let starStr = "";
      for (let i = 0; i < 5; i++) {
        if (i < full) starStr += "★";
        else if (i === full && half) starStr += "★";
        else starStr += `<span class="off">★</span>`;
      }
      return `<div class="star-row"><span>${type}</span><span class="stars">${starStr}</span></div>`;
    })
    .join("");

  const strengths = present
    .filter((m) => scoringRules[m.entry.inci] && scoringRules[m.entry.inci].score > 0)
    .sort((a, b) => scoringRules[b.entry.inci].score - scoringRules[a.entry.inci].score);
  const risks = present
    .filter((m) => scoringRules[m.entry.inci] && scoringRules[m.entry.inci].score < 0)
    .sort((a, b) => scoringRules[a.entry.inci].score - scoringRules[b.entry.inci].score);

  document.getElementById("strengthsList").innerHTML = strengths.length
    ? strengths.map((m) => `<span class="pill">✅ ${m.entry.inci}</span>`).join("")
    : `<div class="empty-note">Chưa phát hiện điểm mạnh nổi bật.</div>`;

  document.getElementById("risksList").innerHTML = risks.length
    ? risks
        .map((m) => {
          const rule = scoringRules[m.entry.inci];
          const isRisk = rule.score <= -4;
          return `<span class="pill ${isRisk ? "risk" : "warn"}">${isRisk ? "🔴" : "⚠"} ${m.entry.inci}</span>`;
        })
        .join("")
    : `<div class="empty-note">Không phát hiện thành phần đáng lưu ý.</div>`;

  const interactionCard = document.getElementById("interactionCard");
  interactionCard.innerHTML = interactions.length
    ? interactions
        .map((r) => `<div class="interaction-item"><span>🔗</span><div><b>${r.ingredients.join(" + ")}</b><br>${r.message}</div></div>`)
        .join("")
    : `<div class="empty-note">Không phát hiện tương tác đáng chú ý giữa các thành phần trong danh sách này.</div>`;

  const explainList = document.getElementById("explainList");
  const explainItems = present
    .filter((m) => scoringRules[m.entry.inci])
    .map((m) => ({ name: m.entry.inci, ...scoringRules[m.entry.inci] }))
    .sort((a, b) => b.score - a.score);
  explainList.innerHTML = explainItems.length
    ? explainItems
        .map(
          (it) => `
      <div class="explain-item">
        <div class="explain-head"><span class="explain-title">${it.score >= 0 ? "✅" : "❌"} ${it.score > 0 ? "+" : ""}${it.score} điểm — ${it.name}</span></div>
        <div class="explain-body">${it.reason}</div>
        <div class="explain-meta"><span>Mức độ ảnh hưởng: <b>${it.level}</b></span><span>Nguồn: <b class="refs">${(it.references || []).join(", ")}</b></span></div>
      </div>`
        )
        .join("")
    : `<div class="empty-note">Không có mục cộng/trừ điểm chi tiết cho danh sách này.</div>`;

  const ingList = document.getElementById("ingredientList");
  document.getElementById("ingCountBadge").textContent = `${present.length}/${total} thành phần được nhận diện`;
  ingList.innerHTML = matched
    .map((m) => {
      if (!m.matched) {
        return `<div class="ing-card"><div class="ing-top">
          <div><span class="ing-pos">${m.index + 1}</span><span class="ing-inci">${m.raw}</span><div class="ing-common">Không tìm thấy trong cơ sở dữ liệu</div></div>
          <span class="ing-badge badge-caution">❓ Chưa xác định</span>
        </div><div class="ing-desc">Không đủ dữ liệu để phân tích thành phần này. Hãy kiểm tra lại chính tả tên INCI, hoặc nhờ quản trị viên bổ sung vào cơ sở dữ liệu.</div></div>`;
      }
      const e = m.entry,
        c = m.concentration,
        role = SkinCheckEngine.roleTag(e, c);
      return `<div class="ing-card">
        <div class="ing-top">
          <div><span class="ing-pos">${m.index + 1}</span><span class="ing-inci">${e.inci}</span><div class="ing-common">${e.common_name} · ${e.category}</div></div>
          <span class="ing-badge ${role.cls}">${role.icon} ${role.label}</span>
        </div>
        <div class="ing-desc">${e.description}</div>
        <div class="conc-bar-wrap">
          <div class="conc-label"><span>Ước lượng nồng độ: <b>${c.range}</b> (${c.tier})</span><span>Độ tin cậy: ${c.confidence}</span></div>
          <div class="conc-track"><div class="conc-fill" style="width:${c.barPct}%"></div></div>
        </div>
        <div class="ing-tags">${e.functions.map((f) => `<span class="pill">${f}</span>`).join("")}</div>
        <div class="ing-meta-grid">
          <div><span>An toàn</span>${e.safety}</div>
          <div><span>Bằng chứng</span>${e.evidence}</div>
          <div><span>Kích ứng</span>${e.irritation}/10</div>
          <div><span>Gây bít tắc</span>${e.comedogenic}/5</div>
          <div><span>Thai kỳ</span>${e.pregnancy}</div>
          <div><span>Nguồn</span><span class="refs">${e.references.join(", ")}</span></div>
        </div>
      </div>`;
    })
    .join("");

  const groupCard = document.getElementById("groupCard");
  const groups = {};
  present.forEach((m) => {
    (groups[m.entry.category] = groups[m.entry.category] || []).push(m.entry.inci);
  });
  groupCard.innerHTML =
    Object.entries(groups)
      .map(
        ([cat, items]) =>
          `<div style="margin-bottom:14px;"><b style="font-size:13.5px;">${cat}</b><div style="margin-top:6px;">${items.map((i) => `<span class="pill">${i}</span>`).join("")}</div></div>`
      )
      .join("") || `<div class="empty-note">Chưa có dữ liệu phân nhóm.</div>`;

  const unmatchedCard = document.getElementById("unmatchedCard");
  if (unmatched.length) {
    unmatchedCard.classList.remove("hidden");
    unmatchedCard.innerHTML = `<b>Không nhận diện được ${unmatched.length} thành phần:</b> ${unmatched.map((m) => m.raw).join(", ")}. Có thể do lỗi chính tả, tên khác hoặc chưa có trong cơ sở dữ liệu hiện tại.`;
  } else {
    unmatchedCard.classList.add("hidden");
  }

  document.getElementById("results").scrollIntoView({ behavior: "smooth", block: "start" });
}

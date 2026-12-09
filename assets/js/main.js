// main.js — dùng chung cho mọi trang
// 1. Chế độ đêm MỘNGMEE  2. Lightbox phóng to ảnh  3. Hiện dần khi cuộn
// 4. Nút lên đầu trang   5. Form góp ý            6. Quiz  7. Tường lời nhắn
(function () {
  // localStorage có thể bị chặn → bọc try/catch
  function load(key, def) { try { var v = localStorage.getItem(key); return v === null ? def : JSON.parse(v); } catch (e) { return def; } }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  /* ---------- 1. Chế độ đêm ---------- */
  var themeBtn = document.getElementById("theme-btn");
  function applyTheme(night) {
    document.body.classList.toggle("night-mode", night);
    if (themeBtn) themeBtn.textContent = night ? "✿" : "☾";
  }
  applyTheme(load("amee-night", false));
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var night = !document.body.classList.contains("night-mode");
    applyTheme(night); save("amee-night", night);
  });

  /* ---------- 2. Lightbox ---------- */
  var box = document.createElement("div");
  box.className = "lightbox";
  box.innerHTML = '<button type="button" aria-label="Close">×</button><img alt=""><p></p>';
  document.body.appendChild(box);
  var img = box.querySelector("img"), cap = box.querySelector("p");
  function close() { box.classList.remove("open"); }
  box.addEventListener("click", function (e) { if (e.target !== img) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  document.querySelectorAll("[data-zoom]").forEach(function (el) {
    el.addEventListener("click", function () {
      var src = el.tagName === "IMG" ? el : el.querySelector("img");
      img.src = src.src;
      cap.textContent = el.getAttribute("data-zoom") || src.alt;
      box.classList.add("open");
    });
  });

  /* ---------- 3. Hiện dần khi cuộn ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll(".panel, .gallery figure, .box, .project, .concert, .news-item, .artist, .videos .vid")
      .forEach(function (el) { el.classList.add("reveal"); io.observe(el); });
  }

  /* ---------- 4. Nút lên đầu trang ---------- */
  var top = document.createElement("button");
  top.className = "to-top"; top.type = "button"; top.title = "Back to top"; top.textContent = "↑";
  document.body.appendChild(top);
  top.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  window.addEventListener("scroll", function () { top.classList.toggle("show", window.scrollY > 500); });

  /* ---------- Nút Enter ở trang chào: đặt dreAMEE (Intro) làm nhạc nền, phát ngay khi vào Home ---------- */
  var enter = document.querySelector("[data-enter]");
  if (enter) enter.addEventListener("click", function () {
    var old = load("amee-player", {}) || {};
    save("amee-player", { i: 0, t: 0, on: true, v: old.v != null ? old.v : 0.8, bg: true, rep: old.rep, shuf: old.shuf });
  });

  /* ---------- 5. Form góp ý ---------- */
  var form = document.getElementById("feedback");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    document.getElementById("thanks").classList.add("show");
    form.reset();
  });

  /* ---------- 6. Quiz ---------- */
  var quiz = document.getElementById("quiz-form");
  if (quiz) {
    var result = document.getElementById("quiz-result");
    quiz.addEventListener("submit", function (e) {
      e.preventDefault();
      var qs = quiz.querySelectorAll(".q"), score = 0;
      qs.forEach(function (q) {
        var ans = q.getAttribute("data-answer");
        var picked = q.querySelector("input:checked");
        var labels = q.querySelectorAll("label");
        var old = q.querySelector(".explain"); if (old) old.remove();
        q.classList.remove("right", "wrong");
        var ok = picked && picked.value === ans;
        if (ok) score++;
        q.classList.add(ok ? "right" : "wrong");
        var ex = document.createElement("span");
        ex.className = "explain";
        ex.textContent = ok ? "✓ Correct!" : "✗ Correct answer: " + labels[ans].textContent.trim();
        q.appendChild(ex);
      });
      var pct = Math.round(score / qs.length * 100);
      var msg = pct === 100 ? "A true fan! AMEE would be proud of you 💗"
              : pct >= 70 ? "Great job! You really are a dreamer like AMEE ✿"
              : pct >= 40 ? "Not bad! Visit the Profile page to learn more about AMEE."
              : "No worries — let's listen to more AMEE songs ♪";
      result.innerHTML = "<b>" + pct + "%</b>You got " + score + "/" + qs.length + " right. " + msg;
      result.classList.add("show");
      result.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    quiz.addEventListener("reset", function () {
      quiz.querySelectorAll(".q").forEach(function (q) {
        q.classList.remove("right", "wrong");
        var ex = q.querySelector(".explain"); if (ex) ex.remove();
      });
      result.classList.remove("show");
    });
  }

  /* ---------- 7. Tường lời nhắn ---------- */
  var noteForm = document.getElementById("note-form");
  if (noteForm) {
    var wall = document.getElementById("note-wall");
    function addNote(n) {
      var d = document.createElement("div");
      d.className = "sticky";
      var p = document.createElement("p"); p.textContent = n.text;
      var b = document.createElement("b"); b.textContent = "— " + n.name;
      d.appendChild(p); d.appendChild(b);
      wall.insertBefore(d, wall.firstChild);
    }
    var notes = load("amee-notes", []);
    notes.forEach(addNote);
    noteForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = { name: document.getElementById("note-name").value.trim(), text: document.getElementById("note-text").value.trim() };
      if (!n.name || !n.text) return;
      notes.push(n); save("amee-notes", notes.slice(-30));
      addNote(n); noteForm.reset();
    });
  }
})();

/* ===== v2: slider, đăng ký email, mở tab theo #hash, đánh dấu subnav ===== */
(function () {
  // ---------- Slider ----------
  var slider = document.querySelector(".slider");
  if (slider) {
    var track = slider.querySelector(".slides"), slides = track.children, n = slides.length, i = 0, timer;
    var dots = slider.querySelector(".dots");
    for (var k = 0; k < n; k++) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Slide " + (k + 1));
      b.addEventListener("click", (function (k) { return function () { go(k); restart(); }; })(k));
      dots.appendChild(b);
    }
    function go(k) {
      i = (k + n) % n;
      track.style.transform = "translateX(" + (-100 * i) + "%)";
      [].forEach.call(dots.children, function (d, j) { d.classList.toggle("on", j === i); });
    }
    function restart() { clearInterval(timer); timer = setInterval(function () { go(i + 1); }, 5000); }
    slider.querySelector(".prev").addEventListener("click", function () { go(i - 1); restart(); });
    slider.querySelector(".next").addEventListener("click", function () { go(i + 1); restart(); });
    go(0); restart();
  }

  // ---------- Đăng ký email ở footer ----------
  var su = document.getElementById("signup");
  if (su) su.addEventListener("submit", function (e) {
    e.preventDefault();
    document.getElementById("signup-msg").textContent = "Thank you! (Demo form — no email is actually sent.)";
    su.reset();
  });

  // ---------- Mở đúng tab khi vào bằng #picture, #video, #schedule... ----------
  var map = { picture: "t-picture", video: "t-video", "behind-the-scenes": "t-bts", schedule: "e-schedule", concerts: "e-concerts" };
  function openTab() {
    var id = map[location.hash.slice(1)];
    if (id) { var r = document.getElementById(id); if (r) r.checked = true; }
  }
  openTab(); window.addEventListener("hashchange", openTab);

  // ---------- Đánh dấu mục đang xem trên subnav ----------
  var links = document.querySelectorAll(".subnav a");
  if (links.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    document.querySelectorAll(".psec").forEach(function (s) { io.observe(s); });
  }
})();

// player.js — trình phát nhạc dùng chung cho mọi trang
// Danh sách bài nằm trong HTML (<li data-src data-title data-artist data-cover>),
// muốn thêm bài chỉ cần thêm một <li> trong playlist, không phải sửa file này.
(function () {
  var audio = document.getElementById("audio");
  if (!audio) return;

  var $ = function (id) { return document.getElementById(id); };
  var items = [].slice.call(document.querySelectorAll("#pl-list li"));
  var tracks = items.map(function (li) {
    return { src: li.dataset.src, title: li.dataset.title, artist: li.dataset.artist, cover: li.dataset.cover };
  });
  var current = 0, seeking = false;
  // bgIntro = true: dreAMEE (Intro) đang là nhạc nền mặc định → phát lặp lại.
  // Người dùng chọn bài khác → bgIntro = false, bài đó thành nhạc nền.
  var bgIntro = false;
  var isHome = !!document.querySelector(".hero");
  // repeat: "off" (hết bài → bài kế, hết danh sách thì quay lại đầu) | "one" (lặp lại bài đang nghe)
  // shuffle: true → bài kế được chọn ngẫu nhiên; history lưu các bài đã nghe để nút ⏮ quay lại
  var repeat = "off", shuffle = false, history = [];

  function fmt(s) {                           // 83 → "1:23"
    if (!isFinite(s)) return "0:00";
    s = Math.floor(s);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  // ---------- nạp một bài ----------
  function load(i) {
    current = (i + tracks.length) % tracks.length;
    var t = tracks[current];
    audio.src = t.src;
    $("pl-title").textContent = t.title;
    $("pl-artist").textContent = t.artist;
    $("pl-cover").src = t.cover;
    // trang Home: ảnh bìa vuông cạnh đĩa than đổi theo bài đang phát (ảnh AMEE giữa đĩa giữ nguyên)
    var heroCover = document.querySelector(".stage .cover img");
    if (heroCover && heroCover.getAttribute("src") !== t.cover) {
      heroCover.classList.add("swap");                       // mờ đi
      setTimeout(function () {
        heroCover.src = t.cover; heroCover.alt = t.title;
        heroCover.classList.remove("swap");                  // hiện ảnh mới
      }, 250);
    }
    $("pl-seek").value = 0;
    $("pl-cur").textContent = "0:00";
    // tô sáng bài đang phát ở mọi nơi có data-play / trong playlist
    items.forEach(function (li, j) { li.classList.toggle("playing", j === current); });
    document.querySelectorAll("[data-play]").forEach(function (el) {
      el.classList.toggle("playing", +el.dataset.play === current && !el.closest(".stage") && !el.classList.contains("btn"));
    });
  }
  function syncLoop() { audio.loop = bgIntro || repeat === "one"; }
  function play(i, keepBg) {
    if (!keepBg) { bgIntro = false; syncLoop(); }           // người dùng tự chọn → thôi lặp intro
    if (i !== undefined && i !== current) { history.push(current); if (history.length > 50) history.shift(); }
    if (i !== undefined && (i !== current || !audio.src)) load(i);
    if (!audio.src) load(current);
    audio.play().catch(function () {});       // trình duyệt có thể chặn tự phát → bỏ qua
  }
  function toggle() { audio.paused ? play(undefined, true) : audio.pause(); }

  // trình duyệt chặn tự phát khi người dùng chưa bấm gì → chờ lần bấm/chạm/gõ phím đầu tiên rồi phát
  function autoplay() {
    audio.play().catch(function () {
      function start(e) {
        // bấm đúng nút phát / đĩa than thì để nút đó tự xử lý, tránh vừa phát đã bị dừng
        if (!e.target.closest("[data-play], .player") && audio.paused) audio.play().catch(function () {});
        ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { document.removeEventListener(ev, start, true); });
      }
      ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, start, true); });
    });
  }

  // ---------- nút điều khiển ----------
  $("pl-play").addEventListener("click", toggle);
  function nextIndex() {                      // bài kế: ngẫu nhiên (khác bài hiện tại) hoặc theo thứ tự
    if (!shuffle || tracks.length < 2) return current + 1;
    var r; do { r = Math.floor(Math.random() * tracks.length); } while (r === current);
    return r;
  }
  $("pl-prev").addEventListener("click", function () {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }         // đang nghe quá 3 giây → về đầu bài
    if (shuffle && history.length) { var h = history.pop(); play(h); history.pop(); }
    else play(current - 1);
  });
  $("pl-next").addEventListener("click", function () { play(nextIndex()); });
  audio.addEventListener("ended", function () { play(nextIndex(), true); });   // hết bài → bài tiếp (lặp 1 bài thì audio.loop tự xử lý)

  // ---------- nút ngẫu nhiên / lặp lại ----------
  var shufBtn = $("pl-shuffle"), repBtn = $("pl-repeat");
  function paintModes() {
    if (shufBtn) { shufBtn.classList.toggle("on", shuffle); shufBtn.title = "Shuffle: " + (shuffle ? "on" : "off"); }
    if (repBtn) {
      repBtn.classList.toggle("on", repeat === "one");
      repBtn.classList.toggle("rep-one", repeat === "one");
      repBtn.title = "Repeat: " + (repeat === "one" ? "this song" : "off");
    }
  }
  if (shufBtn) shufBtn.addEventListener("click", function () { shuffle = !shuffle; paintModes(); });
  if (repBtn) repBtn.addEventListener("click", function () {
    repeat = repeat === "one" ? "off" : "one";
    if (repeat === "off") bgIntro = false;     // tắt lặp → intro cũng thôi lặp
    syncLoop(); paintModes();
  });

  // trạng thái phát → class trên <body> để CSS đổi biểu tượng, hạ cần đọc đĩa than
  audio.addEventListener("play", function () { document.body.classList.add("is-playing"); });
  audio.addEventListener("pause", function () { document.body.classList.remove("is-playing"); });

  // ---------- thanh tua & thời gian ----------
  audio.addEventListener("loadedmetadata", function () { $("pl-dur").textContent = fmt(audio.duration); });
  audio.addEventListener("timeupdate", function () {
    if (!seeking && audio.duration) $("pl-seek").value = audio.currentTime / audio.duration * 100;
    $("pl-cur").textContent = fmt(audio.currentTime);
  });
  $("pl-seek").addEventListener("input", function () {
    seeking = true;
    if (audio.duration) $("pl-cur").textContent = fmt(this.value / 100 * audio.duration);
  });
  $("pl-seek").addEventListener("change", function () {
    if (audio.duration) audio.currentTime = this.value / 100 * audio.duration;
    seeking = false;
  });

  // ---------- âm lượng ----------
  $("pl-vol").addEventListener("input", function () { audio.volume = +this.value; });
  audio.volume = +$("pl-vol").value;

  // ---------- ngăn kéo playlist ----------
  var drawer = $("pl-drawer"), listBtn = $("pl-list-btn");
  listBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    listBtn.classList.toggle("on", drawer.classList.toggle("open"));
  });
  document.addEventListener("click", function (e) {    // bấm ra ngoài thì đóng
    if (!drawer.contains(e.target)) { drawer.classList.remove("open"); listBtn.classList.remove("on"); }
  });
  items.forEach(function (li, j) { li.addEventListener("click", function () { play(j); }); });

  // ---------- mọi nút có data-play="số thứ tự bài" trên trang ----------
  document.querySelectorAll("[data-play]").forEach(function (el) {
    el.addEventListener("click", function () {
      var i = +el.dataset.play;
      if (i === current && !audio.paused) audio.pause(); else play(i);
    });
  });

  // ---------- nhớ bài & vị trí khi chuyển trang ----------
  // Mỗi trang HTML tải lại từ đầu nên nhạc sẽ dừng; lưu lại để trang sau phát tiếp.
  function saveState() {
    try {
      localStorage.setItem("amee-player", JSON.stringify({ i: current, t: audio.currentTime || 0, on: !audio.paused, v: audio.volume, bg: bgIntro, rep: repeat, shuf: shuffle }));
    } catch (e) {}
  }
  window.addEventListener("pagehide", saveState);
  var state = null;
  try { state = JSON.parse(localStorage.getItem("amee-player")); } catch (e) {}
  if (state && tracks[state.i]) {
    load(state.i);
    bgIntro = !!state.bg;
    repeat = state.rep === "one" ? "one" : "off"; shuffle = !!state.shuf;
    syncLoop(); paintModes();
    audio.volume = $("pl-vol").value = state.v != null ? state.v : 0.8;
    audio.preload = "metadata";               // nạp thông tin bài để tua về đúng giây đã lưu
    audio.addEventListener("loadedmetadata", function once() {
      audio.currentTime = state.t || 0;
      audio.removeEventListener("loadedmetadata", once);
    });
    if (state.on) autoplay();
  } else {
    load(0);
    if (isHome) {                             // lần đầu vào Home: intro làm nhạc nền, lặp lại
      bgIntro = true; syncLoop();
      autoplay();
    }
  }
})();

/* ============================================================
   بين لحظاتنا
   ============================================================ */
(function () {
  "use strict";

  var C = window.CONTENT || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pad = function (n) { return n < 10 ? "0" + n : String(n); };
  var arabicDigits = function (n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };

  /* ---------------- المحتوى ---------------- */
  function renderContent() {
    var letter = $("#screen-letter");
    $(".letter-title", letter).textContent = C.letterTitle || "";
    $("#btn-open", letter).textContent = C.openButton || "افتح عالمنا";

    var box = $("#letter-lines");
    box.innerHTML = "";
    (C.letter || []).forEach(function (line) {
      var p = document.createElement("p");
      p.textContent = line;
      box.appendChild(p);
    });

    var beg = $("#screen-beginning");
    $$(".kicker", beg)[0].textContent = C.beginningKicker || "";
    $(".caption", beg).textContent = C.beginningCaption || "";
    $(".kicker--light", beg).textContent = C.birthdayKicker || "";
    $(".bday-date", beg).textContent = (C.birthdayLabel ? C.birthdayLabel + " · " : "") + formatBirthdayShort();
    $("#btn-memories", beg).textContent = C.memoriesButton || "نشوف ذكرياتنا؟";

    var gal = $("#screen-gallery");
    $(".gallery-title", gal).textContent = C.galleryTitle || "";
    $(".gallery-sub", gal).textContent = C.gallerySubtitle || "";

    var cl = $("#screen-closing");
    $(".closing-line", cl).textContent = C.closingLine || "";
    $(".closing-sub", cl).textContent = C.closingSub || "";
    $(".signature", cl).textContent = C.signature || "";
  }

  function parseDate(str) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(str || "").trim());
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0);
  }

  function formatFirstTalk() {
    var d = parseDate(C.firstTalk);
    if (!d) return "";
    try {
      return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", year: "numeric" }).format(d);
    } catch (e) {
      return arabicDigits(d.getDate()) + " / " + arabicDigits(d.getMonth() + 1) + " / " + arabicDigits(d.getFullYear());
    }
  }

  function formatBirthdayShort() {
    var b = C.birthday || { day: 15, month: 6 };
    try {
      var d = new Date(2024, b.month - 1, b.day);
      return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long" }).format(d);
    } catch (e) {
      return arabicDigits(b.day) + " / " + arabicDigits(b.month);
    }
  }

  /* ---------------- الشاشات ---------------- */
  var ORDER = ["letter", "beginning", "gallery", "closing"];
  var current = 0;
  var STORE_KEY = "bain-lahzatna:screen";

  function screenEl(i) { return document.getElementById("screen-" + ORDER[i]); }

  function activate(i, animate) {
    var next = screenEl(i);
    var prev = screenEl(current);
    if (!next) return;
    if (prev && prev !== next) {
      prev.classList.remove("is-active");
      window.setTimeout(function () { if (!prev.classList.contains("is-active")) prev.hidden = true; }, animate === false ? 0 : 720);
    }
    next.hidden = false;
    next.scrollTop = 0;
    if (animate === false) {
      next.classList.add("is-active");
    } else {
      /* إجبار المتصفح يحسب التنسيق الأول عشان الانتقال يشتغل من غير تأخير */
      void next.offsetWidth;
      next.classList.add("is-active");
    }
    current = i;
    try { window.localStorage.setItem(STORE_KEY, String(i)); } catch (e) {}
    if (ORDER[i] === "letter") runLetterReveal(animate !== false);
    if (ORDER[i] === "beginning") runStagger($("#screen-beginning"), animate !== false);
    if (ORDER[i] === "gallery") observeGallery();
  }

  function runLetterReveal(animate) {
    var letter = $("#screen-letter");
    var kicker = $(".kicker", letter);
    var title = $(".letter-title", letter);
    var lines = $$("#letter-lines p");
    var btn = $("#btn-open", letter);
    var base = animate ? 0 : 0;
    var step = animate && !reduceMotion ? 350 : 0;

    kicker.classList.add("in");
    window.setTimeout(function () { title.classList.add("in"); }, animate ? 250 : 0);
    lines.forEach(function (p, i) {
      window.setTimeout(function () { p.classList.add("in"); }, base + 600 + i * step);
    });
    window.setTimeout(function () { btn.classList.add("in"); }, base + 600 + lines.length * step + (animate ? 600 : 0));
  }

  function runStagger(screen, animate) {
    var items = $$("[data-reveal]", screen);
    var step = animate && !reduceMotion ? 200 : 0;
    items.forEach(function (el, i) {
      window.setTimeout(function () { el.classList.add("in"); }, i * step);
    });
    $$(".counter", screen).forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------------- العدادات ---------------- */
  var countersEls = {};

  function setCounter(scope, unit, value) {
    var el = countersEls[scope] && countersEls[scope][unit];
    if (!el) return;
    var next = arabicDigits(unit === "days" ? String(value) : pad(value));
    if (el.textContent !== next) el.textContent = next;
  }

  function collectCounters() {
    countersEls.love = {};
    countersEls.bday = {};
    $$("#screen-beginning .counters").forEach(function (group) {
      var isBday = group.classList.contains("counters--bday");
      var map = isBday ? countersEls.bday : countersEls.love;
      $$(".counter", group).forEach(function (c) {
        map[c.getAttribute("data-unit")] = $(".num", c);
      });
    });
  }

  function nextBirthday() {
    var b = C.birthday || { day: 15, month: 6 };
    var now = new Date();
    var t = new Date(now.getFullYear(), b.month - 1, b.day, 0, 0, 0, 0);
    if (now.getTime() >= t.getTime() + 86400000) t = new Date(now.getFullYear() + 1, b.month - 1, b.day, 0, 0, 0, 0);
    return t;
  }

  function tick() {
    var start = parseDate(C.firstTalk);
    var now = new Date();

    if (start) {
      var diff = Math.max(0, now.getTime() - start.getTime());
      var s = Math.floor(diff / 1000);
      setCounter("love", "days", Math.floor(s / 86400));
      setCounter("love", "hours", Math.floor((s % 86400) / 3600));
      setCounter("love", "minutes", Math.floor((s % 3600) / 60));
      setCounter("love", "seconds", s % 60);
    }

    var target = nextBirthday();
    var left = Math.max(0, target.getTime() - now.getTime());
    var t = Math.floor(left / 1000);
    setCounter("bday", "days", Math.floor(t / 86400));
    setCounter("bday", "hours", Math.floor((t % 86400) / 3600));
    setCounter("bday", "minutes", Math.floor((t % 3600) / 60));
    setCounter("bday", "seconds", t % 60);
  }

  /* ---------------- المعرض ---------------- */
  var photoList = [];
  var observer = null;

  function buildGallery() {
    var grid = $("#gallery");
    photoList = (C.photos || []).filter(function (p) { return p && p.src; });
    grid.innerHTML = "";
    grid.className = "gallery";
    if (photoList.length === 1) grid.classList.add("gallery--one");
    else if (photoList.length === 6) grid.classList.add("gallery--six");
    else if (photoList.length === 12) grid.classList.add("gallery--twelve");

    photoList.forEach(function (photo, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "shot";
      btn.setAttribute("aria-label", photo.caption ? photo.caption : "صورة " + (i + 1));
      var img = document.createElement("img");
      img.src = photo.src;
      img.alt = photo.caption || "ذكرى " + (i + 1);
      img.loading = "lazy";
      img.decoding = "async";
      btn.appendChild(img);
      if (photo.caption) {
        var cap = document.createElement("figcaption");
        cap.textContent = photo.caption;
        btn.appendChild(cap);
      }
      btn.addEventListener("click", function () { openLightbox(i); });
      grid.appendChild(btn);
    });
  }

  function observeGallery() {
    var shots = $$("#gallery .shot");
    if (!("IntersectionObserver" in window) || reduceMotion) {
      shots.forEach(function (s) { s.classList.add("in"); });
      return;
    }
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { root: null, rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    shots.forEach(function (s) { observer.observe(s); });
    /* شبكة أمان: لو المتصفح ما شغّلش المراقب، نظهّر اللي في الشاشة */
    window.setTimeout(function () {
      shots.forEach(function (s) {
        if (s.classList.contains("in")) return;
        var r = s.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) s.classList.add("in");
      });
    }, 1400);
  }

  /* ---------------- اللايت بوكس ---------------- */
  var lbIndex = 0;

  function openLightbox(i) {
    if (!photoList.length) return;
    lbIndex = i;
    var lb = $("#lightbox");
    lb.hidden = false;
    $("#lb-img").src = photoList[i].src;
    $("#lb-img").alt = photoList[i].caption || "";
    window.requestAnimationFrame(function () { lb.classList.add("in"); });
    document.body.style.overflow = "hidden";
    $("#lb-close").focus();
  }

  function closeLightbox() {
    var lb = $("#lightbox");
    lb.classList.remove("in");
    window.setTimeout(function () { lb.hidden = true; }, 280);
    document.body.style.overflow = "";
  }

  function stepLightbox(dir) {
    if (!photoList.length) return;
    lbIndex = (lbIndex + dir + photoList.length) % photoList.length;
    $("#lb-img").src = photoList[lbIndex].src;
    $("#lb-img").alt = photoList[lbIndex].caption || "";
  }

  /* ---------------- الصوت ---------------- */
  var audio = null;
  var soundBtn = $("#btn-sound");

  function startAudio() {
    if (!C.song || audio) return;
    audio = new Audio(C.song);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0;
    soundBtn.hidden = false;
    var play = audio.play();
    if (play && play.catch) play.catch(function () { /* المتصفح رفض التشغيل التلقائي */ });
    var target = 0.55;
    var fade = window.setInterval(function () {
      if (!audio) return window.clearInterval(fade);
      audio.volume = Math.min(target, audio.volume + 0.05);
      if (audio.volume >= target) window.clearInterval(fade);
    }, 120);
  }

  function toggleSound() {
    if (!audio) return;
    var off = soundBtn.getAttribute("aria-pressed") === "true";
    if (off) {
      audio.play().catch(function () {});
      soundBtn.setAttribute("aria-pressed", "false");
      soundBtn.setAttribute("aria-label", "إيقاف الموسيقى");
    } else {
      audio.pause();
      soundBtn.setAttribute("aria-pressed", "true");
      soundBtn.setAttribute("aria-label", "تشغيل الموسيقى");
    }
  }

  /* ---------------- التشغيل ---------------- */
  function init() {
    renderContent();
    buildGallery();
    collectCounters();

    var first = parseDate(C.firstTalk);
    if (first) $("#first-date").textContent = formatFirstTalk();
    tick();
    window.setInterval(function () { if (!document.hidden) tick(); }, 1000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });

    var stored = 0;
    try { stored = Number(window.localStorage.getItem(STORE_KEY) || 0) || 0; } catch (e) {}
    if (stored < 0 || stored >= ORDER.length) stored = 0;

    var hashIndex = ORDER.indexOf(String(window.location.hash || "").replace(/^#\/?/, ""));
    if (hashIndex > -1) stored = hashIndex;

    ORDER.forEach(function (name, i) {
      var el = screenEl(i);
      el.hidden = i !== stored;
      if (i === stored) el.classList.add("is-active");
      else el.classList.remove("is-active");
    });
    current = stored;
    if (stored === 0) runLetterReveal(true);
    else {
      runStagger($("#screen-beginning"), false);
      if (stored === 2) observeGallery();
    }

    $("#btn-open").addEventListener("click", function () {
      startAudio();
      activate(1, true);
    });
    $("#btn-memories").addEventListener("click", function () { activate(2, true); });
    $("#btn-closing").addEventListener("click", function () { activate(3, true); });
    $("#btn-restart").addEventListener("click", function (e) {
      e.preventDefault();
      try { window.localStorage.removeItem(STORE_KEY); } catch (err) {}
      activate(0, true);
    });

    soundBtn.addEventListener("click", toggleSound);

    $("#lb-close").addEventListener("click", closeLightbox);
    $("#lb-prev").addEventListener("click", function () { stepLightbox(-1); });
    $("#lb-next").addEventListener("click", function () { stepLightbox(1); });
    $("#lightbox").addEventListener("click", function (e) {
      if (e.target === $("#lightbox")) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if ($("#lightbox").hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(1);
      if (e.key === "ArrowRight") stepLightbox(-1);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

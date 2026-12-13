/* app.js: il funzionamento del libretto. Di solito non serve modificarlo.
   I testi stanno in index.html (un <article class="song"> per ogni anachid). */

(function () {
  "use strict";

  var SVG = "http://www.w3.org/2000/svg";
  var root = document.documentElement;
  var app = document.getElementById("app");
  var home = document.getElementById("home");
  var songs = [].slice.call(document.querySelectorAll("article.song"));
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Preferenze salvate sul telefono di chi legge ---------- */
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, val) { try { localStorage.setItem(key, String(val)); } catch (e) {} }

  var fs = 1.45;
  var savedFs = parseFloat(load("nasim-fs"));
  if (savedFs >= 1.1 && savedFs <= 2.4) { fs = savedFs; }
  function applyFs() { root.style.setProperty("--fs", fs + "rem"); }
  applyFs();

  var showPh = load("nasim-ph") === "1";    // fonetica accesa o spenta
  app.classList.toggle("show-ph", showPh);
  var wantWake = false;

  /* ---------- Piccoli aiuti ---------- */
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }
  function icon(id, cls) {
    var s = document.createElementNS(SVG, "svg");
    if (cls) { s.setAttribute("class", cls); }
    s.setAttribute("aria-hidden", "true");
    var u = document.createElementNS(SVG, "use");
    u.setAttribute("href", "#" + id);
    s.appendChild(u);
    return s;
  }
  function num(n) {
    try { return n.toLocaleString("ar-EG"); } catch (e) { return String(n); }
  }

  var phButtons = [], wakeButtons = [];
  function syncButtons() {
    phButtons.forEach(function (b) { b.setAttribute("aria-pressed", showPh ? "true" : "false"); });
    wakeButtons.forEach(function (b) { b.setAttribute("aria-pressed", wantWake ? "true" : "false"); });
  }

  /* ---------- Schermo sempre acceso mentre si canta ---------- */
  var wl = null;
  function acquire() {
    if (!wantWake || !navigator.wakeLock) { return; }
    navigator.wakeLock.request("screen").then(function (l) {
      wl = l;
      l.addEventListener("release", function () { wl = null; });
    }).catch(function () {});
  }
  function release() { if (wl) { try { wl.release(); } catch (e) {} wl = null; } }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") { acquire(); }
  });

  /* ---------- Indice, generato dai titoli degli anachid ---------- */
  var index = document.getElementById("index");
  songs.forEach(function (s, i) {
    var title = s.querySelector("h2").textContent;
    var li = el("li");
    li.style.setProperty("--i", String(Math.min(i, 14)));
    var a = el("a");
    a.href = "#n" + (i + 1);
    var no = el("span", "no");
    no.appendChild(icon("star8o"));
    no.appendChild(el("b", null, num(i + 1)));
    a.appendChild(no);
    a.appendChild(el("span", null, title));
    li.appendChild(a);
    index.appendChild(li);
  });

  /* ---------- Ogni anachid: barra in alto, numero, ornamento, navigazione in fondo ---------- */
  songs.forEach(function (s, i) {
    s.id = "n" + (i + 1);
    s.hidden = true;
    s.classList.add("page");

    var h2 = s.querySelector("h2");
    s.insertBefore(el("p", "pos", "النشيد " + num(i + 1) + " من " + num(songs.length)), h2);
    h2.insertAdjacentElement("afterend", el("div", "gap orn"));

    // ritardo a cascata per le righe
    var n = 0;
    [].forEach.call(s.children, function (c) {
      if (c.tagName === "P" || c.classList.contains("laz") || c.classList.contains("gap")) {
        c.style.setProperty("--i", String(Math.min(n++, 24)));
      }
    });

    var bar = el("div", "bar");
    var back = el("a", null, "→ الفهرس");
    back.href = "#";
    bar.appendChild(back);

    var tools = el("div", "tools");

    var minus = el("button", null, "أ−");
    minus.type = "button"; minus.setAttribute("aria-label", "Testo più piccolo");
    var plus = el("button", null, "أ+");
    plus.type = "button"; plus.setAttribute("aria-label", "Testo più grande");
    function step(d) {
      fs = Math.min(2.4, Math.max(1.1, Math.round((fs + d) * 100) / 100));
      applyFs();
      save("nasim-fs", fs);
    }
    minus.addEventListener("click", function () { step(-0.15); });
    plus.addEventListener("click", function () { step(0.15); });
    tools.appendChild(minus);
    tools.appendChild(plus);

    // il pulsante Phonétique compare solo se l'anachid ha almeno una riga con <i class="ph">
    if (s.querySelector(".ph")) {
      var phBtn = el("button", null, "Phonétique");
      phBtn.type = "button";
      phBtn.addEventListener("click", function () {
        showPh = !showPh;
        app.classList.toggle("show-ph", showPh);
        save("nasim-ph", showPh ? "1" : "0");
        syncButtons();
      });
      phButtons.push(phBtn);
      tools.appendChild(phBtn);
    }

    if (navigator.wakeLock) {
      var wake = el("button", null, "الشاشة شاعلة");
      wake.type = "button";
      wake.addEventListener("click", function () {
        wantWake = !wantWake;
        syncButtons();
        if (wantWake) { acquire(); } else { release(); }
      });
      wakeButtons.push(wake);
      tools.appendChild(wake);
    }
    bar.appendChild(tools);
    s.insertBefore(bar, s.firstChild);

    var pager = el("nav", "pager");
    if (i > 0) {
      var p = el("a", null, "→ " + songs[i - 1].querySelector("h2").textContent);
      p.href = "#n" + i;
      pager.appendChild(p);
    } else {
      pager.appendChild(el("span"));
    }
    var nx;
    if (i < songs.length - 1) {
      nx = el("a", null, songs[i + 1].querySelector("h2").textContent + " ←");
      nx.href = "#n" + (i + 2);
    } else {
      nx = el("a", null, "الفهرس ←");
      nx.href = "#";
    }
    pager.appendChild(nx);
    s.appendChild(pager);
  });
  syncButtons();

  /* ---------- Indirizzi: #n3 apre il terzo anachid, nessun # apre l'indice ---------- */
  function route() {
    var m = /^n(\d+)$/.exec(location.hash.replace("#", ""));
    var i = m ? parseInt(m[1], 10) - 1 : -1;
    var target = (i >= 0 && i < songs.length) ? songs[i] : home;
    home.hidden = (target !== home);
    songs.forEach(function (s) { s.hidden = (s !== target); });
    if (target === home) { release(); wantWake = false; syncButtons(); } else { acquire(); }
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();

  /* ---------- Fiori, stelle e lune che salgono piano ---------- */
  (function floaters() {
    var box = document.getElementById("bg");
    if (!box || reduce) { return; }
    var types = ["star8f", "flower", "crescent", "flower", "star8f", "crescent"];
    var cols = ["--gold", "--rose", "--emerald", "--blue", "--gold", "--rose"];
    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    for (var k = 0; k < 18; k++) {
      var f = icon(types[k % types.length], "fl");
      var size = 16 + rnd() * 28;
      f.style.width = size + "px";
      f.style.height = size + "px";
      f.style.left = (rnd() * 96) + "%";
      f.style.color = "var(" + cols[k % cols.length] + ")";
      f.style.setProperty("--o", (0.13 + rnd() * 0.15).toFixed(2));
      f.style.setProperty("--sx", Math.round(rnd() * 90 - 45) + "px");
      f.style.setProperty("--rot", Math.round(rnd() * 360 - 180) + "deg");
      f.style.animationDuration = (30 + rnd() * 34).toFixed(1) + "s";
      f.style.animationDelay = "-" + (rnd() * 60).toFixed(1) + "s";
      box.appendChild(f);
    }
  })();

  /* ---------- Click: onda dorata sui pulsanti e piccole stelle dove tocchi ---------- */
  var sparkColors = ["var(--gold)", "var(--rose)", "var(--emerald)", "var(--blue)"];

  function ripple(host, e) {
    var r = host.getBoundingClientRect();
    var d = Math.max(r.width, r.height) * 2;
    var s = el("span", "rip");
    s.style.width = d + "px";
    s.style.height = d + "px";
    var cx = e.detail === 0 ? r.width / 2 : e.clientX - r.left;
    var cy = e.detail === 0 ? r.height / 2 : e.clientY - r.top;
    s.style.left = (cx - d / 2) + "px";
    s.style.top = (cy - d / 2) + "px";
    host.appendChild(s);
    s.addEventListener("animationend", function () { s.remove(); });
  }

  function burst(x, y) {
    var count = 9;
    for (var k = 0; k < count; k++) {
      var angle = (Math.PI * 2 * k) / count + Math.random() * 0.5;
      var dist = 34 + Math.random() * 34;
      var sp = icon(k % 3 === 0 ? "flower" : "star8f", "spark");
      sp.style.left = x + "px";
      sp.style.top = y + "px";
      sp.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      sp.style.setProperty("--dy", Math.sin(angle) * dist + "px");
      sp.style.setProperty("--c", sparkColors[k % sparkColors.length]);
      sp.addEventListener("animationend", function () { this.remove(); });
      document.body.appendChild(sp);
    }
  }

  document.addEventListener("click", function (e) {
    if (reduce) { return; }
    var host = e.target.closest ? e.target.closest("a, button") : null;
    if (host) { ripple(host, e); }
    if (e.detail !== 0) { burst(e.clientX, e.clientY); }
  });
})();

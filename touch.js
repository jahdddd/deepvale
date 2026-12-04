// Deepvale on-screen touch controls. The game reads window.dvState every frame and
// calls window.dvTake() to collect one-shot button taps.
(function () {
  if (window.dvInstalled) return;
  window.dvInstalled = true;
  var held = { L: false, R: false, J: false, D: false };
  var build = false;
  var queue = [];
  window.dvMode = "title";
  function sync() {
    window.dvState = (held.L ? "L" : "") + (held.R ? "R" : "") + (held.J ? "J" : "") +
      (held.D ? "D" : "") + (build ? "P" : "");
  }
  sync();
  window.dvTake = function () { var s = queue.join(","); queue = []; return s; };
  window.dvPush = function (a) { queue.push(a); };   // used by the Android Back button

  var css = document.createElement("style");
  css.textContent =
    ".dvb{position:fixed;z-index:9999;display:flex;align-items:center;justify-content:center;" +
    "font:bold 15px monospace;color:#fff;background:rgba(20,22,40,.42);border:2px solid rgba(255,255,255,.45);" +
    "border-radius:14px;user-select:none;-webkit-user-select:none;touch-action:none;text-shadow:1px 1px 0 #000}" +
    ".dvb.on{background:rgba(255,224,110,.45);border-color:#ffe06e}" +
    ".dvbig{width:74px;height:74px;font-size:30px}" +
    ".dvsm{width:64px;height:40px;font-size:13px}" +
    "#dvpad.title .dvb{display:none} #dvpad.ui .dvmove{display:none}" +
    "html,body{background:#000 !important;overflow:hidden;touch-action:none}";
  document.head.appendChild(css);
  var pad = document.createElement("div");
  pad.id = "dvpad";
  document.body.appendChild(pad);

  function button(label, cls, style, onDown, onUp) {
    var b = document.createElement("div");
    b.className = "dvb " + cls;
    b.textContent = label;
    b.setAttribute("style", style);
    var down = function (e) {
      e.preventDefault(); e.stopPropagation();
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
      b.classList.add("on"); onDown(b);
    };
    var up = function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!b.classList.contains("on")) return;
      b.classList.remove("on"); if (onUp) onUp(b);
    };
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    pad.appendChild(b);
    return b;
  }
  function hold(k) { return [function () { held[k] = true; sync(); }, function () { held[k] = false; sync(); }]; }
  function tap(a) { return [function () { queue.push(a); }, null]; }

  var h;
  h = hold("L"); button("◀", "dvbig dvmove", "left:14px;bottom:16px", h[0], h[1]);
  h = hold("R"); button("▶", "dvbig dvmove", "left:100px;bottom:16px", h[0], h[1]);
  h = hold("J"); button("▲", "dvbig dvmove", "right:14px;bottom:16px", h[0], h[1]);
  h = hold("D"); button("▼", "dvsm dvmove", "right:100px;bottom:33px", h[0], h[1]);

  var y = 14;
  function side(label, act, always) {
    var t = tap(act);
    var b = button(label, "dvsm" + (always ? "" : " dvmove"), "right:8px;top:" + y + "px", t[0], t[1]);
    y += 44; return b;
  }
  side("MENU", "menu", true);
  side("BAG", "bag", true);
  var modeBtn = side("MINE", "mode");
  modeBtn.addEventListener("pointerdown", function () {
    build = !build; sync();
    modeBtn.textContent = build ? "BUILD" : "MINE";
    modeBtn.style.borderColor = build ? "#78e678" : "";
  });
  side("HOME", "home");
  side("TALK", "talk");

  // SLEEP: only shown while you stand next to a bed (window.dvBed = "bed"), WAKE while sleeping.
  var t = tap("sleep");
  var sleepBtn = button("SLEEP", "dvsm dvsleep", "left:190px;bottom:33px;width:76px;display:none", t[0], t[1]);
  window.dvBed = "";
  var lastBed = null;
  setInterval(function () {
    var bd = window.dvMode === "play" ? (window.dvBed || "") : "";
    if (bd === lastBed) return;
    lastBed = bd;
    sleepBtn.style.display = bd ? "flex" : "none";
    sleepBtn.textContent = bd === "wake" ? "WAKE UP" : "SLEEP";
    sleepBtn.style.borderColor = bd === "wake" ? "#b4beff" : "";
  }, 120);

  // Where the finger really is, in canvas pixels. The game's own mouse events only learn the
  // position from pointer *movement*, so a plain tap would otherwise land where the last one did.
  window.dvPtr = "";
  function track(e) {
    var c = document.getElementById("canvas");
    if (!c || e.target !== c) return;
    var r = c.getBoundingClientRect();
    if (!r.width || !r.height) return;
    window.dvPtr = Math.round((e.clientX - r.left) * c.width / r.width) + "," +
      Math.round((e.clientY - r.top) * c.height / r.height);
  }
  window.addEventListener("pointerdown", track, true);
  window.addEventListener("pointermove", track, true);

  setInterval(function () {
    var m = window.dvMode || "title";
    pad.className = m === "play" ? "" : m;
    if (m !== "play") { held.L = held.R = held.J = held.D = false; sync(); }
  }, 150);
  document.addEventListener("visibilitychange", function () { if (document.hidden) queue.push("save"); });
  window.addEventListener("pagehide", function () { queue.push("save"); });
})();

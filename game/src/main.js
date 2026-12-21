// The Cartographer's Vault — a one-room escape game.
// Three locks: the stopped clock, the desk drawer, the vault keypad.
// The code is hidden in plain sight, in the bright stars of the window.
"use strict";

const cv = document.getElementById("game");
const ctx = cv.getContext("2d");
const W = 1280, H = 720;

const S = {
  view: "title",          // title | room | win
  overlay: null,          // book | clock | window | keypad | notebook | chart
  startedAt: 0, elapsed: 0, frozen: false,
  moves: 0, hints: 0, keypadTries: 0,
  clockH: 9, clockM: 5, clockSolved: false,
  readBook: false, gotKey: false, keyUsed: false,
  drawerOpen: false, gotScrewdriver: false, readChart: false,
  ventOpen: false, gotFuse: false, fuseIn: false,
  paintingTilted: false, doorOpen: false,
  globeSpin: 0, globeVel: 0,
  inventory: [], selected: null,
  notes: [], keypadEntry: "", keypadShake: 0,
  toast: "", toastUntil: 0,
  hover: null, mouse: { x: 0, y: 0 },
  winTime: 0,
};
let buttons = []; // immediate-mode buttons rebuilt every frame

const ITEMS = {
  key:         { name: "Brass key",    draw: (c, x, y) => drawKeyIcon(c, x, y, 1.25) },
  screwdriver: { name: "Screwdriver",  draw: (c, x, y) => drawScrewdriverIcon(c, x, y, 1.15) },
  fuse:        { name: "Ceramic fuse", draw: (c, x, y) => drawFuseIcon(c, x, y, 1.2) },
  chart:       { name: "Star chart",   draw: (c, x, y) => drawChartIcon(c, x, y, 1.05) },
};

function toast(msg, ms) { S.toast = msg; S.toastUntil = performance.now() + (ms || 4200); }
function addItem(id) { if (!S.inventory.includes(id)) S.inventory.push(id); }
function removeItem(id) {
  S.inventory = S.inventory.filter((i) => i !== id);
  if (S.selected === id) S.selected = null;
}
function addNote(text) { if (!S.notes.includes(text)) S.notes.push(text); }
function locksDone() { return (S.clockSolved ? 1 : 0) + (S.drawerOpen ? 1 : 0) + (S.doorOpen ? 1 : 0); }
function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ":" + String(s).padStart(2, "0");
}

// ---------------------------------------------------------------- hotspots
const HOTSPOTS = [
  { id: "keypad", x: 1190, y: 416, w: 62, h: 96, label: "Vault keypad" },
  { id: "door", x: 1156, y: 138, w: 124, h: 412, label: "Steel vault door" },
  { id: "fusebox", x: 1086, y: 242, w: 72, h: 92, label: "Fuse box" },
  { id: "drawer", x: 806, y: 446, w: 134, h: 78, label: "Desk drawer" },
  { id: "desktop", x: 786, y: 372, w: 286, h: 58, label: "Charts, candle & globe" },
  { id: "vent", x: 600, y: 440, w: 120, h: 86, label: "Vent grille" },
  { id: "window", x: 544, y: 84, w: 232, h: 318, label: "Arched window" },
  { id: "painting", x: 438, y: 136, w: 112, h: 146, label: "Painting of a ship" },
  { id: "chest", x: 434, y: 460, w: 120, h: 92, label: "Iron-bound chest" },
  { id: "clock", x: 310, y: 94, w: 120, h: 452, label: "Grandfather clock" },
  { id: "book", x: 146, y: 208, w: 76, h: 104, label: "A teal book, gilt wave" },
  { id: "shelf", x: 56, y: 92, w: 232, h: 456, label: "Bookshelf" },
  { id: "rug", x: 430, y: 552, w: 460, h: 76, label: "Star-pattern rug" },
  { id: "plant", x: 1030, y: 448, w: 76, h: 140, label: "A patient plant" },
];
function hotspotAt(x, y) {
  if (S.view !== "room" || S.overlay) return null;
  return HOTSPOTS.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) || null;
}

function useOn(id) {
  const sel = S.selected;
  S.moves++;
  switch (id) {
    case "book":
      if (!S.readBook) { S.overlay = "book"; Snd.page(); }
      else toast("“Tides & Hours” — you have its secret already. (N for notebook)");
      break;
    case "shelf": toast("Atlases, almanacs, tide tables… one teal spine has a gilt wave on it."); Snd.click(); break;
    case "clock":
      if (S.clockSolved && !S.gotKey) {
        S.gotKey = true; addItem("key"); Snd.pickup();
        toast("Inside the sprung compartment: a brass key. Taken.");
      } else { S.overlay = "clock"; Snd.click(); }
      break;
    case "painting":
      if (!S.paintingTilted) {
        S.paintingTilted = true; Snd.drawer();
        toast("The painting swings aside. A chalk arrow points right — toward the window.");
        addNote("Behind the painting: a chalk arrow pointing at the window.");
      } else toast("A little ship under a painted moon. The chalk arrow still points at the window.");
      break;
    case "window": S.overlay = "window"; Snd.click(); break;
    case "drawer":
      if (S.drawerOpen) {
        if (!S.gotScrewdriver) {
          S.gotScrewdriver = true; addItem("screwdriver"); Snd.pickup();
          toast("From the drawer: a screwdriver. Taken.");
        } else if (!S.readChart) { S.overlay = "chart"; Snd.page(); }
        else toast("The drawer is empty now, but for dust and a smell of cedar.");
      } else if (sel === "key") {
        S.drawerOpen = true; S.keyUsed = true; removeItem("key"); Snd.keyTurn(); setTimeout(() => Snd.drawer(), 220);
        toast("The brass key turns. Inside: a screwdriver and a folded star chart.");
      } else if (S.inventory.includes("key")) toast("Locked. Select the brass key below, then click the drawer.");
      else { Snd.clank(); toast("Locked fast. The keyhole is brass, old, and smug."); }
      break;
    case "desktop":
      S.globeVel = 0.22; Snd.click();
      toast("Half-finished charts of a coastline that does not exist. The globe spins, pleased with itself.");
      break;
    case "vent":
      if (S.ventOpen) {
        if (!S.gotFuse) { S.gotFuse = true; addItem("fuse"); Snd.pickup(); toast("Behind the grille: a ceramic fuse, warm to the touch. Taken."); }
        else toast("Dust, a dead moth, and the ghost of warm air.");
      } else if (sel === "screwdriver") {
        S.ventOpen = true; Snd.screw(); setTimeout(() => Snd.clank(), 620);
        toast("Four screws later the grille swings down. Something glints inside…");
      } else if (S.inventory.includes("screwdriver")) toast("Four flat-head screws. Select the screwdriver, then click the grille.");
      else { Snd.clank(); toast("Screwed shut with four flat-head screws."); }
      break;
    case "fusebox":
      if (S.fuseIn) toast("The fuse hums contentedly. Somewhere, a keypad wakes up.");
      else if (sel === "fuse") {
        S.fuseIn = true; removeItem("fuse"); Snd.power();
        toast("The fuse seats with a click. The vault keypad lights up green.");
        addNote("Keypad powered. It wants a 4-digit code.");
      } else if (S.inventory.includes("fuse")) toast("An empty fuse socket. Select the ceramic fuse, then click here.");
      else toast("A fuse box with an empty socket and a blinking red eye. The keypad is dead without it.");
      break;
    case "keypad":
      if (S.doorOpen) return winGame();
      if (!S.fuseIn) { Snd.buzz(); toast("Dead. No power — the fuse box beside the door is empty."); }
      else { S.overlay = "keypad"; S.keypadEntry = ""; Snd.beep(3); }
      break;
    case "door":
      if (S.doorOpen) return winGame();
      Snd.clank();
      toast(S.fuseIn ? "A foot of steel. Only the keypad can persuade it." : "A foot of steel, and its keypad is dark. It needs power first.");
      break;
    case "chest": Snd.clank(); toast("Locked, and the keyhole is the wrong shape entirely. A decoy, or a savings account."); break;
    case "rug": toast("Woven stars, none of them bright. The real ones are outside the window."); Snd.click(); break;
    case "plant": toast("It has survived the cartographer's absence better than you have."); Snd.click(); break;
  }
  if (sel && S.selected === sel && id !== "drawer" && id !== "vent" && id !== "fusebox") S.selected = null;
}

function winGame() {
  S.view = "win"; S.overlay = null; S.frozen = true;
  S.winTime = S.elapsed;
  Snd.win();
  const best = Number(localStorage.getItem("vault-best") || 0);
  if (!best || S.winTime < best) localStorage.setItem("vault-best", String(Math.round(S.winTime)));
}

function hint() {
  S.hints++;
  let msg;
  if (!S.readBook) msg = "Hint: one book on the shelf is not like the others — teal, with a gilt wave.";
  else if (!S.clockSolved) msg = "Hint: the clock stopped at a meaningful time. Set its hands to the hour in the book, then press the pendulum catch.";
  else if (!S.gotKey) msg = "Hint: the clock's base compartment sprang open. Click the clock to take what is inside.";
  else if (!S.drawerOpen) msg = "Hint: brass key, brass keyhole — the desk drawer. Select the key first.";
  else if (!S.readChart) msg = "Hint: empty the drawer — take the screwdriver and read the folded star chart.";
  else if (!S.ventOpen) msg = "Hint: four flat-head screws on the vent grille, and you own a screwdriver.";
  else if (!S.gotFuse) msg = "Hint: something glints inside the open vent. Click it.";
  else if (!S.fuseIn) msg = "Hint: the fuse belongs in the fuse box beside the vault door.";
  else if (!S.doorOpen) msg = "Hint: count the bright stars in each window pane — top-left, top-right, bottom-left, bottom-right. That is the code.";
  else msg = "Hint: the door is open. Walk out.";
  toast(msg, 6500);
  Snd.beep(1);
}

// ---------------------------------------------------------------- drawing
function text(str, x, y, size, color, align, bold) {
  ctx.fillStyle = color;
  ctx.font = (bold ? "bold " : "") + size + "px Georgia, serif";
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}
function button(x, y, w, h, label, fn, opts) {
  opts = opts || {};
  const hov = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  ctx.fillStyle = opts.fill || (hov ? "#3d4a73" : "#2a3352");
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = hov ? "#ffd977" : "#55628a"; ctx.lineWidth = hov ? 2.4 : 1.6;
  rr(ctx, x, y, w, h, 9); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.color || "#e9e2cf", "center", true);
  buttons.push({ x, y, w, h, fn });
  return hov;
}

function drawHUD(t) {
  ctx.fillStyle = "#121830"; ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = "#c9a24d"; ctx.fillRect(0, 54, W, 2);
  text("⚿  THE CARTOGRAPHER'S VAULT", 22, 28, 21, "#ffd977", "left", true);
  // locks progress
  const labels = ["Clock", "Drawer", "Vault"];
  const done = [S.clockSolved, S.drawerOpen, S.doorOpen];
  labels.forEach((lb, i) => {
    const x = 470 + i * 118;
    ctx.fillStyle = done[i] ? "#2e5e3a" : "#232a44";
    rr(ctx, x, 11, 106, 32, 16); ctx.fill();
    ctx.strokeStyle = done[i] ? "#7dffb0" : "#55628a"; ctx.lineWidth = 1.6;
    rr(ctx, x, 11, 106, 32, 16); ctx.stroke();
    text((done[i] ? "🔓 " : "🔒 ") + lb, x + 53, 28, 16, done[i] ? "#c9ffd9" : "#aab4cc", "center", true);
  });
  text("⏱ " + fmtTime(S.elapsed), 880, 28, 20, "#e9e2cf", "center", true);
  text("Moves " + S.moves, 978, 28, 17, "#aab4cc", "center");
  button(1046, 10, 104, 34, "📓 Notes", () => { S.overlay = S.overlay === "notebook" ? null : "notebook"; Snd.page(); }, { size: 16 });
  button(1160, 10, 100, 34, "💡 Hint", () => hint(), { size: 16 });
}

function drawInventory(t) {
  ctx.fillStyle = "#121830"; ctx.fillRect(0, 636, W, 84);
  ctx.fillStyle = "#c9a24d"; ctx.fillRect(0, 636, W, 2);
  text("INVENTORY", 22, 678, 15, "#8d97b5", "left", true);
  if (!S.inventory.length) text("— empty pockets, for now —", 140, 678, 16, "#5a6480");
  S.inventory.forEach((id, i) => {
    const x = 140 + i * 118, y = 646, w = 106, h = 64;
    const sel = S.selected === id;
    ctx.fillStyle = sel ? "#3d4a73" : "#1c2440";
    rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = sel ? "#ffd977" : "#3d4a73"; ctx.lineWidth = sel ? 3 : 1.6;
    rr(ctx, x, y, w, h, 10); ctx.stroke();
    if (sel) glow(ctx, x + w / 2, y + 26, 44, "rgba(255,217,119,0.35)");
    ITEMS[id].draw(ctx, x + w / 2, y + 25);
    text(ITEMS[id].name, x + w / 2, y + 52, 13.5, sel ? "#ffe9a8" : "#c9d2ea", "center", true);
    buttons.push({ x, y, w, h, fn: () => clickItem(id) });
  });
  if (S.selected) text("Selected: " + ITEMS[S.selected].name + " — now click where it belongs", 1248, 678, 16, "#ffe9a8", "right");
  else if (S.hover) text(S.hover.label, 1248, 678, 17, "#c9d2ea", "right");
}
function clickItem(id) {
  Snd.click();
  if (id === "chart") { S.overlay = "chart"; Snd.page(); return; }
  S.selected = S.selected === id ? null : id;
}

function drawToast(t) {
  if (!S.toast || t > S.toastUntil) return;
  ctx.font = "19px Georgia, serif";
  const w = Math.min(1120, ctx.measureText(S.toast).width + 56);
  const x = (W - w) / 2, y = 580;
  ctx.fillStyle = "rgba(10,13,26,0.92)"; rr(ctx, x, y, w, 44, 12); ctx.fill();
  ctx.strokeStyle = "#c9a24d"; ctx.lineWidth = 1.6; rr(ctx, x, y, w, 44, 12); ctx.stroke();
  text(S.toast, W / 2, y + 23, 19, "#f2e7c4", "center");
}

function panel(w, h, title) {
  ctx.fillStyle = "rgba(5,7,14,0.72)"; ctx.fillRect(0, 54, W, 582);
  const x = (W - w) / 2, y = 54 + (582 - h) / 2;
  ctx.fillStyle = "#1a2138"; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = "#c9a24d"; ctx.lineWidth = 2.4; rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(title, W / 2, y + 36, 27, "#ffd977", "center", true);
  button(x + w - 56, y + 14, 42, 42, "✕", () => { S.overlay = null; Snd.click(); }, { size: 19 });
  return { x, y, w, h };
}

function drawBookOverlay() {
  const p = panel(640, 470, "“Tides & Hours”");
  const x = p.x + 60, y = p.y + 92;
  ctx.fillStyle = "#e6dcc0"; rr(ctx, x, y, p.w - 120, 250, 6); ctx.fill();
  ctx.strokeStyle = "#b3a37c"; ctx.lineWidth = 2; rr(ctx, x, y, p.w - 120, 250, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W / 2, y + 8); ctx.lineTo(W / 2, y + 242); ctx.stroke();
  const lines = [
    "“The tide turned at seventeen",
    "past four, and the old clock",
    "stopped to listen.",
    "",
    "Wind her hands back to that",
    "hour, and she will give up",
    "what she keeps in her base.”",
  ];
  lines.forEach((ln, i) => text(ln, W / 2 - 128, y + 44 + i * 29, 20, "#3a3222", "center", i === 0));
  // gilt wave doodle
  ctx.strokeStyle = "#b08a3e"; ctx.lineWidth = 2.4; ctx.beginPath();
  for (let px = 0; px <= 90; px += 3) ctx.lineTo(W / 2 + 66 + px, y + 196 + Math.sin(px * 0.16) * 6);
  ctx.stroke();
  star(ctx, W / 2 + 128, y + 120, 13, "#b08a3e");
  text("A margin note, in pencil: “4:17 — don't forget again, old fool.”", W / 2, p.y + 378, 18, "#c9d2ea", "center");
  button(W / 2 - 130, p.y + 402, 260, 48, S.readBook ? "Close the book" : "Memorise & close", () => {
    if (!S.readBook) {
      S.readBook = true;
      addNote("“Tides & Hours”: the clock stopped at 4:17. Set its hands there.");
      toast("Noted in your notebook: the clock stopped at 4:17.");
    }
    S.overlay = null; Snd.page();
  });
}

function drawClockOverlay(t) {
  const p = panel(680, 500, "The grandfather clock");
  const cx = p.x + 190, cy = p.y + 262, r = 128;
  ctx.fillStyle = "#e9dfc8"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = "#b08a3e"; ctx.lineWidth = 9; ctx.stroke();
  const numerals = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  numerals.forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    text(n, cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30), 24, "#33302a", "center", true);
  });
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    ctx.strokeStyle = "#8a7a52"; ctx.lineWidth = i % 5 ? 1.4 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
    ctx.lineTo(cx + Math.cos(a) * (r - (i % 5 ? 13 : 18)), cy + Math.sin(a) * (r - (i % 5 ? 13 : 18)));
    ctx.stroke();
  }
  const ha = ((S.clockH % 12) + S.clockM / 60) / 12 * Math.PI * 2 - Math.PI / 2;
  const ma = S.clockM / 60 * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = "#22201c"; ctx.lineCap = "round";
  ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * 64, cy + Math.sin(ha) * 64); ctx.stroke();
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * 98, cy + Math.sin(ma) * 98); ctx.stroke();
  ctx.fillStyle = "#b08a3e"; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 7); ctx.fill();

  const bx = p.x + 400;
  text("Set the hands", bx + 105, p.y + 120, 21, "#c9d2ea", "center", true);
  text(String(S.clockH).padStart(2, "0") + ":" + String(S.clockM).padStart(2, "0"),
    bx + 105, p.y + 168, 52, "#ffe9a8", "center", true);
  const adj = (dh, dm) => () => {
    if (S.clockSolved) return;
    S.clockH = ((S.clockH - 1 + dh + 12) % 12) + 1;
    S.clockM = (S.clockM + dm + 60) % 60;
    Snd.tick();
  };
  button(bx, p.y + 206, 96, 46, "Hour −", adj(-1, 0), { size: 17 });
  button(bx + 114, p.y + 206, 96, 46, "Hour +", adj(1, 0), { size: 17 });
  button(bx, p.y + 264, 96, 46, "Min −", adj(0, -1), { size: 17 });
  button(bx + 114, p.y + 264, 96, 46, "Min +", adj(0, 1), { size: 17 });
  button(bx, p.y + 322, 96, 46, "−10 min", adj(0, -10), { size: 17 });
  button(bx + 114, p.y + 322, 96, 46, "+10 min", adj(0, 10), { size: 17 });
  if (S.clockSolved) {
    text("✓ She ticks again, content.", bx + 105, p.y + 414, 19, "#7dffb0", "center", true);
  } else {
    button(bx - 6, p.y + 390, 222, 54, "Press the pendulum catch", () => {
      S.moves++;
      if (S.clockH === CLOCK_ANSWER.h && S.clockM === CLOCK_ANSWER.m) {
        S.clockSolved = true; Snd.chime();
        S.overlay = null;
        toast("CLUNK — a compartment springs open in the clock's base. Something brass glints.");
        addNote("Clock set to 4:17 — base compartment opened.");
      } else { Snd.buzz(); toast("A dull thunk. The clock keeps its secret. (What hour did the tide turn?)"); }
    }, { size: 17, fill: "#5e4a1f" });
  }
}

function drawWindowOverlay(t) {
  const p = panel(680, 510, "The arched window");
  const x = p.x + 150, y = p.y + 84, w = 380, h = 330;
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#0a1230"); sky.addColorStop(1, "#1d2c5e");
  ctx.fillStyle = sky; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, 10); ctx.clip();
  glow(ctx, x + w - 66, y + 58, 84, "rgba(220,232,255,0.35)");
  ctx.fillStyle = "#e8efff"; ctx.beginPath(); ctx.arc(x + w - 66, y + 58, 30, 0, 7); ctx.fill();
  for (let i = 0; i < 110; i++) {
    const sx = x + 10 + seeded(i * 13 + 5) * (w - 20);
    const sy = y + 12 + seeded(i * 17 + 9) * (h - 40);
    ctx.fillStyle = `rgba(210,225,255,${0.2 + seeded(i) * 0.4})`;
    ctx.beginPath(); ctx.arc(sx, sy, 1.4, 0, 7); ctx.fill();
  }
  const panes = [[x + 16, y + 16], [x + w / 2 + 14, y + 16], [x + 16, y + h / 2 + 14], [x + w / 2 + 14, y + h / 2 + 14]];
  panes.forEach(([px, py], pi) => {
    for (let i = 0; i < PANE_STARS[pi]; i++) {
      const sx = px + 26 + seeded(pi * 31 + i * 7 + 3) * 118;
      const sy = py + 24 + seeded(pi * 41 + i * 11 + 6) * 104;
      const tw = 0.8 + Math.sin(t / 500 + pi * 2 + i * 1.7) * 0.2;
      glow(ctx, sx, sy, 30 * tw, "rgba(255,226,150,0.55)");
      star(ctx, sx, sy, 13 * tw, "#ffe9a8");
    }
  });
  ctx.restore();
  ctx.fillStyle = "#141a2e";
  ctx.fillRect(x + w / 2 - 6, y, 12, h);
  ctx.fillRect(x, y + h / 2 - 6, w, 12);
  ctx.strokeStyle = "#2e3a5f"; ctx.lineWidth = 5; rr(ctx, x, y, w, h, 10); ctx.stroke();
  text("Four panes. In each, a few stars burn brighter than the rest…", W / 2, p.y + 442, 19, "#c9d2ea", "center");
  button(W / 2 - 110, p.y + 458, 220, 42, "Step back", () => { S.overlay = null; Snd.click(); }, { size: 17 });
}

function drawChartOverlay() {
  const p = panel(640, 480, "The folded star chart");
  const x = p.x + 80, y = p.y + 88;
  ctx.fillStyle = "#e6dcc0"; rr(ctx, x, y, p.w - 160, 240, 6); ctx.fill();
  ctx.strokeStyle = "#b3a37c"; ctx.lineWidth = 2; rr(ctx, x, y, p.w - 160, 240, 6); ctx.stroke();
  // mini window sketch with bright stars
  const wx = x + 52, wy = y + 34, ww = 150, wh = 172;
  ctx.fillStyle = "#16224a"; rr(ctx, wx, wy, ww, wh, 8); ctx.fill();
  const panes = [[wx + 8, wy + 8], [wx + ww / 2 + 6, wy + 8], [wx + 8, wy + wh / 2 + 6], [wx + ww / 2 + 6, wy + wh / 2 + 6]];
  panes.forEach(([px, py], pi) => {
    for (let i = 0; i < PANE_STARS[pi]; i++) {
      const sx = px + 12 + seeded(pi * 31 + i * 7 + 3) * 42;
      const sy = py + 12 + seeded(pi * 41 + i * 11 + 6) * 52;
      star(ctx, sx, sy, 6.5, "#ffe9a8");
    }
  });
  ctx.strokeStyle = "#e6dcc0"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
  const lines = [
    "“Count only the bright ones,",
    "pane by pane, as you read:",
    "top-left, top-right,",
    "bottom-left, bottom-right.",
    "",
    "Four counts. Four digits.",
    "The vault will know them.”",
  ];
  lines.forEach((ln, i) => text(ln, x + 330, y + 52 + i * 28, 19, "#3a3222", "center", i === 0));
  button(W / 2 - 140, p.y + 392, 280, 50, S.readChart ? "Fold it away" : "Take the chart & memorise", () => {
    if (!S.readChart) {
      S.readChart = true; addItem("chart");
      addNote("Star chart: count bright stars per pane (TL, TR, BL, BR) = the keypad code.");
      toast("Star chart taken. Count the bright stars in each window pane.");
    }
    S.overlay = null; Snd.page();
  }, { size: 17 });
}

function drawKeypadOverlay(t) {
  const p = panel(560, 520, "Vault keypad");
  let shakeX = 0;
  if (t < S.keypadShake) shakeX = Math.sin(t / 24) * 7;
  const bx = W / 2 - 130 + shakeX, by = p.y + 86;
  ctx.fillStyle = "#141a2e"; rr(ctx, bx - 26, by - 18, 312, 400, 16); ctx.fill();
  ctx.strokeStyle = "#39415c"; ctx.lineWidth = 3; rr(ctx, bx - 26, by - 18, 312, 400, 16); ctx.stroke();
  // display
  ctx.fillStyle = "#0d2b1a"; rr(ctx, bx, by, 260, 58, 8); ctx.fill();
  ctx.strokeStyle = "#2e5e3a"; ctx.lineWidth = 2; rr(ctx, bx, by, 260, 58, 8); ctx.stroke();
  const shown = (S.keypadEntry + "····").slice(0, 4).split("").join(" ");
  ctx.fillStyle = "#7dffb0"; ctx.font = "bold 40px monospace";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(shown, bx + 130, by + 31);
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⏎"];
  keys.forEach((k, i) => {
    const kx = bx + (i % 3) * 90, ky = by + 78 + Math.floor(i / 3) * 78;
    button(kx, ky, 80, 66, k, () => pressKey(k), {
      size: 27,
      fill: k === "⏎" ? "#2e5e3a" : k === "C" ? "#5e2438" : undefined,
    });
  });
  text("Four digits. The window knows them.", W / 2, p.y + 492 - 14, 17, "#8d97b5", "center");
}
function pressKey(k) {
  if (k === "C") { S.keypadEntry = ""; Snd.beep(0); return; }
  if (k === "⏎") return submitCode();
  if (S.keypadEntry.length >= 4) return;
  S.keypadEntry += k;
  Snd.beep(Number(k));
  if (S.keypadEntry.length === 4) setTimeout(submitCode, 260);
}
function submitCode() {
  if (S.keypadEntry.length < 4) { toast("Four digits, no fewer."); return; }
  S.moves++;
  if (S.keypadEntry === KEYPAD_CODE) {
    S.doorOpen = true; S.overlay = null; Snd.door(); setTimeout(() => Snd.chime(), 500);
    toast("Bolts thunder back. The vault door swings open — daylight! Click the doorway to leave.");
    addNote("Code accepted. The vault is open.");
  } else {
    S.keypadTries++;
    S.keypadShake = performance.now() + 450;
    S.keypadEntry = "";
    Snd.buzz();
    toast("Rejected. Count again — bright stars only, pane by pane.");
  }
}

function drawNotebook() {
  const p = panel(660, 480, "📓 Notebook");
  if (!S.notes.length) {
    text("Blank pages. Examine things; what matters gets written here.", W / 2, p.y + 180, 19, "#8d97b5", "center");
  }
  S.notes.forEach((n, i) => {
    const y = p.y + 116 + i * 56;
    ctx.fillStyle = "#e6dcc0"; rr(ctx, p.x + 56, y - 22, p.w - 112, 46, 8); ctx.fill();
    text("✎  " + n, p.x + 78, y + 1, 17.5, "#3a3222", "left");
  });
  text("Locks opened: " + locksDone() + " / 3   ·   Hints used: " + S.hints + "   ·   Keypad tries: " + S.keypadTries,
    W / 2, p.y + 428, 17, "#8d97b5", "center");
}

function drawTitle(t) {
  drawRoom(ctx, S, t);
  ctx.fillStyle = "rgba(6,8,16,0.62)"; ctx.fillRect(0, 0, W, H);
  glow(ctx, W / 2, 250, 420, "rgba(255,205,110,0.16)");
  star(ctx, W / 2, 118, 17, "#ffe9a8");
  text("THE CARTOGRAPHER'S", W / 2, 188, 58, "#f2e7c4", "center", true);
  text("V A U L T", W / 2, 252, 74, "#ffd977", "center", true);
  text("One room. Three locks. A code hidden in plain sight.", W / 2, 316, 23, "#c9d2ea", "center");
  const lines = [
    "You woke on the rug of a map-maker's vault, the steel door sealed,",
    "the clock stopped, the window full of stars. Everything you need is in this room.",
    "Click to examine · select an item, then click where it belongs · N notebook · H hint",
  ];
  lines.forEach((ln, i) => text(ln, W / 2, 366 + i * 32, 19, "#aab4cc", "center"));
  button(W / 2 - 170, 486, 340, 68, "⚿  Begin the escape", () => {
    S.view = "room"; S.startedAt = performance.now(); S.elapsed = 0;
    Snd.unlock(); Snd.chime();
    toast("The door is sealed. Start with what looks out of place…");
  }, { size: 25, fill: "#5e4a1f" });
  const best = Number(localStorage.getItem("vault-best") || 0);
  if (best) text("Best escape so far: " + fmtTime(best), W / 2, 592, 18, "#8d97b5", "center");
}

function drawWin(t) {
  drawRoom(ctx, S, t);
  ctx.fillStyle = "rgba(20,14,4,0.45)"; ctx.fillRect(0, 0, W, H);
  // confetti stars
  for (let i = 0; i < 60; i++) {
    const x = seeded(i * 7 + 1) * W;
    const y = ((seeded(i * 11 + 2) * H + t / 14 * (0.5 + seeded(i))) % (H + 40)) - 20;
    star(ctx, x, y, 4 + seeded(i * 3) * 6, ["#ffe9a8", "#7dffb0", "#a8c8ff", "#ffb0c8"][i % 4]);
  }
  const p = panel(680, 470, "☀ You escaped the vault!");
  const rating = S.hints === 0 && S.winTime < 300 ? "★★★  Master cartographer"
    : S.hints <= 2 ? "★★☆  Seasoned escape artist" : "★☆☆  Out is out!";
  text(rating, W / 2, p.y + 108, 30, "#ffd977", "center", true);
  const rows = [
    ["Escape time", fmtTime(S.winTime)],
    ["Moves", String(S.moves)],
    ["Hints used", String(S.hints)],
    ["Keypad tries", String(S.keypadTries)],
    ["Locks opened", locksDone() + " / 3"],
  ];
  rows.forEach(([k, v], i) => {
    const y = p.y + 168 + i * 44;
    text(k, W / 2 - 190, y, 21, "#aab4cc", "left");
    text(v, W / 2 + 190, y, 21, "#f2e7c4", "right", true);
    ctx.strokeStyle = "rgba(201,162,77,0.3)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2 - 190, y + 21); ctx.lineTo(W / 2 + 190, y + 21); ctx.stroke();
  });
  const best = Number(localStorage.getItem("vault-best") || 0);
  if (best) text("Best escape: " + fmtTime(best), W / 2, p.y + 398, 18, "#8d97b5", "center");
  button(W / 2 - 150, p.y + 414 - 6, 300, 54, "↻  Escape again", () => location.reload(), { size: 21, fill: "#5e4a1f" });
}

// ---------------------------------------------------------------- input & loop
function toGame(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
cv.addEventListener("mousemove", (e) => {
  S.mouse = toGame(e);
  S.hover = hotspotAt(S.mouse.x, S.mouse.y);
  const overButton = buttons.some((b) => S.mouse.x >= b.x && S.mouse.x <= b.x + b.w && S.mouse.y >= b.y && S.mouse.y <= b.y + b.h);
  cv.style.cursor = (S.hover || overButton) ? "pointer" : "default";
});
cv.addEventListener("click", (e) => {
  Snd.unlock();
  const { x, y } = toGame(e);
  S.mouse = { x, y };
  // topmost button wins (later registrations are on top)
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; }
  }
  const h = hotspotAt(x, y);
  if (h) useOn(h.id);
});
window.addEventListener("keydown", (e) => {
  if (S.view === "title" && (e.key === "Enter" || e.key === " ")) {
    S.view = "room"; S.startedAt = performance.now(); Snd.unlock();
    toast("The door is sealed. Start with what looks out of place…");
    return;
  }
  if (e.key === "Escape") { S.overlay = null; S.selected = null; return; }
  if (S.view !== "room") return;
  const k = e.key.toLowerCase();
  if (k === "n") { S.overlay = S.overlay === "notebook" ? null : "notebook"; Snd.page(); }
  else if (k === "h" && !S.overlay) hint();
  else if (S.overlay === "keypad" && /^[0-9]$/.test(e.key)) pressKey(e.key);
  else if (S.overlay === "keypad" && e.key === "Enter") pressKey("⏎");
  else if (S.overlay === "keypad" && e.key === "Backspace") pressKey("C");
  else if (/^[1-9]$/.test(e.key)) {
    const id = S.inventory[Number(e.key) - 1];
    if (id) clickItem(id);
  }
});

// Screenshot presets (?shot=room|clock|keypad|win) — deterministic states
// the maker uses to capture the game's own screenshots.
(function applyShot() {
  const shot = new URLSearchParams(location.search).get("shot");
  if (!shot) return;
  S.view = "room"; S.frozen = true; S.elapsed = 187; S.moves = 14;
  S.readBook = true;
  addNote("“Tides & Hours”: the clock stopped at 4:17. Set its hands there.");
  if (shot === "title") { S.view = "title"; return; }
  S.clockH = CLOCK_ANSWER.h; S.clockM = CLOCK_ANSWER.m; S.clockSolved = true;
  S.gotKey = true; S.keyUsed = true; S.drawerOpen = true;
  S.gotScrewdriver = true; S.readChart = true;
  addNote("Star chart: count bright stars per pane (TL, TR, BL, BR) = the keypad code.");
  addItem("screwdriver"); addItem("chart");
  if (shot === "room") { S.paintingTilted = true; S.selected = "screwdriver"; return; }
  S.ventOpen = true; S.gotFuse = true; S.fuseIn = true;
  addNote("Keypad powered. It wants a 4-digit code.");
  if (shot === "clock") { S.overlay = "clock"; return; }
  if (shot === "keypad") { S.overlay = "keypad"; S.keypadEntry = "31"; return; }
  if (shot === "win") {
    S.doorOpen = true; S.view = "win"; S.winTime = 264; S.elapsed = 264; S.hints = 1; S.keypadTries = 1;
  }
})();

function frame(t) {
  buttons = [];
  if (S.view === "room" && !S.frozen && S.startedAt) S.elapsed = (t - S.startedAt) / 1000;
  if (S.globeVel > 0.0004) { S.globeSpin += S.globeVel; S.globeVel *= 0.965; }
  ctx.clearRect(0, 0, W, H);
  if (S.view === "title") {
    drawTitle(t);
  } else if (S.view === "win") {
    drawWin(t);
  } else {
    drawRoom(ctx, S, t);
    // hover outline
    if (S.hover && !S.overlay) {
      ctx.strokeStyle = "rgba(255,217,119,0.85)"; ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 6]); ctx.lineDashOffset = -t / 40;
      rr(ctx, S.hover.x, S.hover.y, S.hover.w, S.hover.h, 10); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawHUD(t);
    drawInventory(t);
    if (S.overlay === "book") drawBookOverlay();
    else if (S.overlay === "clock") drawClockOverlay(t);
    else if (S.overlay === "window") drawWindowOverlay(t);
    else if (S.overlay === "chart") drawChartOverlay();
    else if (S.overlay === "keypad") drawKeypadOverlay(t);
    else if (S.overlay === "notebook") drawNotebook();
    drawToast(t);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

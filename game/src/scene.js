// The vault room, drawn entirely with canvas vector art.
// One room, one frame: bookshelf, grandfather clock, star window, desk,
// painting, vent, fuse box and the steel vault door with its keypad.
"use strict";

// Bright stars per window pane (top-left, top-right, bottom-left, bottom-right).
// They are the keypad code, hidden in plain sight.
const PANE_STARS = [3, 1, 4, 2];
const KEYPAD_CODE = PANE_STARS.join("");
const CLOCK_ANSWER = { h: 4, m: 17 };

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function seeded(n) { // deterministic pseudo-random in [0,1)
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function star(c, x, y, r, color) {
  c.save();
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.fill(); c.restore();
}

function drawRoom(c, S, t) {
  // ---- walls & floor -------------------------------------------------
  const wall = c.createLinearGradient(0, 54, 0, 636);
  wall.addColorStop(0, "#2b3350"); wall.addColorStop(0.7, "#232a44"); wall.addColorStop(1, "#1b2138");
  c.fillStyle = wall; c.fillRect(0, 54, 1280, 582);
  // stone courses
  c.strokeStyle = "rgba(255,255,255,0.045)"; c.lineWidth = 2;
  for (let y = 118; y < 540; y += 52) { c.beginPath(); c.moveTo(0, y); c.lineTo(1280, y); c.stroke(); }
  for (let row = 0; row < 9; row++)
    for (let x = (row % 2) * 70; x < 1280; x += 140) {
      c.beginPath(); c.moveTo(x, 66 + row * 52); c.lineTo(x, 118 + row * 52); c.stroke();
    }
  // wainscot + floor
  c.fillStyle = "#171d31"; c.fillRect(0, 520, 1280, 22);
  c.fillStyle = "#3a2c20"; c.fillRect(0, 542, 1280, 94);
  const fl = c.createLinearGradient(0, 542, 0, 636);
  fl.addColorStop(0, "rgba(255,210,150,0.10)"); fl.addColorStop(1, "rgba(0,0,0,0.35)");
  c.fillStyle = fl; c.fillRect(0, 542, 1280, 94);
  c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 2;
  for (let x = -200; x < 1500; x += 92) { c.beginPath(); c.moveTo(x, 636); c.lineTo(x + 130, 542); c.stroke(); }
  c.beginPath(); c.moveTo(0, 574); c.lineTo(1280, 574); c.stroke();
  c.beginPath(); c.moveTo(0, 606); c.lineTo(1280, 606); c.stroke();

  drawWindow(c, S, t);
  drawBookshelf(c, S, t);
  drawClock(c, S, t);
  drawPainting(c, S, t);
  drawVent(c, S);
  drawDesk(c, S, t);
  drawFuseBox(c, S, t);
  drawVaultDoor(c, S, t);
  drawRug(c, S);
  drawPlant(c, t);
  drawChest(c, S);

  // moonlight shaft from the window
  c.save();
  c.globalCompositeOperation = "lighter";
  const shaft = c.createLinearGradient(560, 120, 900, 636);
  shaft.addColorStop(0, "rgba(150,180,255,0.13)");
  shaft.addColorStop(1, "rgba(150,180,255,0)");
  c.fillStyle = shaft;
  c.beginPath();
  c.moveTo(575, 130); c.lineTo(745, 130); c.lineTo(1010, 636); c.lineTo(700, 636);
  c.closePath(); c.fill();
  // dust motes
  c.fillStyle = "rgba(200,220,255,0.5)";
  for (let i = 0; i < 26; i++) {
    const px = 600 + seeded(i * 3 + 1) * 380 + Math.sin(t / 2400 + i) * 9;
    const py = 150 + ((seeded(i * 7 + 2) * 460 + t / 90) % 460);
    c.beginPath(); c.arc(px, py, 1.4, 0, 7); c.fill();
  }
  c.restore();
  // vignette
  const v = c.createRadialGradient(640, 350, 380, 640, 350, 880);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.42)");
  c.fillStyle = v; c.fillRect(0, 54, 1280, 582);
}

function drawWindow(c, S, t) {
  const x = 552, y = 92, w = 216, h = 300;
  // arch frame
  c.fillStyle = "#141a2e";
  c.beginPath();
  c.moveTo(x - 14, y + h); c.lineTo(x - 14, y + 70);
  c.arc(x + w / 2, y + 70, w / 2 + 14, Math.PI, 0);
  c.lineTo(x + w + 14, y + h); c.closePath(); c.fill();
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#0a1230"); sky.addColorStop(1, "#1d2c5e");
  c.fillStyle = sky;
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + 70);
  c.arc(x + w / 2, y + 70, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h); c.closePath(); c.fill();
  c.save();
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + 70);
  c.arc(x + w / 2, y + 70, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h); c.closePath(); c.clip();
  // moon
  glow(c, x + 158, y + 62, 66, "rgba(220,232,255,0.35)");
  c.fillStyle = "#e8efff"; c.beginPath(); c.arc(x + 158, y + 62, 24, 0, 7); c.fill();
  c.fillStyle = "#cdd9f2";
  c.beginPath(); c.arc(x + 150, y + 55, 5, 0, 7); c.fill();
  c.beginPath(); c.arc(x + 166, y + 72, 4, 0, 7); c.fill();
  // distant rooftops
  c.fillStyle = "#0d1738";
  c.beginPath(); c.moveTo(x, y + h);
  const roofs = [38, 62, 30, 78, 46, 66, 34];
  roofs.forEach((rh, i) => {
    const rx = x + i * (w / 6);
    c.lineTo(rx, y + h - rh); c.lineTo(rx + w / 12, y + h - rh - 16); c.lineTo(rx + w / 6, y + h - rh);
  });
  c.lineTo(x + w, y + h); c.closePath(); c.fill();
  // dim stars everywhere
  for (let i = 0; i < 70; i++) {
    const sx = x + 8 + seeded(i * 13 + 5) * (w - 16);
    const sy = y + 14 + seeded(i * 17 + 9) * (h - 90);
    c.fillStyle = `rgba(210,225,255,${0.25 + seeded(i) * 0.4})`;
    c.beginPath(); c.arc(sx, sy, 1.1, 0, 7); c.fill();
  }
  // the bright stars — one cluster per pane, the hidden code
  const panes = [
    [x + 14, y + 30], [x + w / 2 + 12, y + 30],
    [x + 14, y + h / 2 + 16], [x + w / 2 + 12, y + h / 2 + 16],
  ];
  panes.forEach(([px, py], pi) => {
    for (let i = 0; i < PANE_STARS[pi]; i++) {
      const sx = px + 16 + seeded(pi * 31 + i * 7 + 3) * 62;
      const sy = py + 14 + seeded(pi * 41 + i * 11 + 6) * 74;
      const tw = 0.75 + Math.sin(t / 500 + pi * 2 + i * 1.7) * 0.25;
      glow(c, sx, sy, 17 * tw, "rgba(255,226,150,0.55)");
      star(c, sx, sy, 7.5 * tw, "#ffe9a8");
    }
  });
  c.restore();
  // mullions
  c.fillStyle = "#141a2e";
  c.fillRect(x + w / 2 - 5, y - 34, 10, h + 34);
  c.fillRect(x - 4, y + h / 2 + 4, w + 8, 10);
  c.strokeStyle = "#2e3a5f"; c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x - 14, y + h); c.lineTo(x - 14, y + 70);
  c.arc(x + w / 2, y + 70, w / 2 + 14, Math.PI, 0);
  c.lineTo(x + w + 14, y + h); c.stroke();
  // sill + curtains
  c.fillStyle = "#1c2440"; c.fillRect(x - 22, y + h, w + 44, 14);
  c.fillStyle = "#5e2438";
  [x - 30, x + w - 6].forEach((cx) => {
    c.beginPath();
    c.moveTo(cx, y - 26); c.quadraticCurveTo(cx + 26, y + 120, cx + 8, y + h - 30);
    c.quadraticCurveTo(cx - 6, y + 120, cx - 8, y - 26); c.closePath(); c.fill();
    c.fillStyle = "#7a2f47"; c.fillRect(cx - 8, y - 30, 42, 12); c.fillStyle = "#5e2438";
  });
}

const BOOK_COLORS = ["#7a3b2e", "#2e5e4e", "#31497a", "#6e5a1f", "#5b2e63", "#7a5a2e", "#33555e", "#843c4c"];
function drawBookshelf(c, S, t) {
  const x = 64, y = 104, w = 216, h = 438;
  c.fillStyle = "#241811"; rr(c, x - 8, y - 14, w + 16, h + 22, 6); c.fill();
  c.fillStyle = "#33221688"; c.fillRect(x - 8, y - 14, w + 16, 10);
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = y + shelf * 108;
    c.fillStyle = "#17100a"; c.fillRect(x, sy, w, 96);
    let bx = x + 8;
    let i = 0;
    while (bx < x + w - 22) {
      const bw = 13 + seeded(shelf * 40 + i * 3) * 11;
      const bh = 62 + seeded(shelf * 40 + i * 5) * 26;
      const isTide = shelf === 1 && i === 5;
      c.fillStyle = isTide ? "#1f6f6a" : BOOK_COLORS[(shelf * 7 + i * 3) % BOOK_COLORS.length];
      if (isTide && S.readBook) { bx += bw + 3; i++; continue; } // taken off the shelf
      const lean = seeded(shelf * 40 + i) > 0.86 ? 0.1 : 0;
      c.save(); c.translate(bx + bw / 2, sy + 96); c.rotate(lean);
      c.fillRect(-bw / 2, -bh, bw, bh);
      c.fillStyle = "rgba(255,225,160,0.75)";
      c.fillRect(-bw / 2 + 2, -bh + 7, bw - 4, 2);
      c.fillRect(-bw / 2 + 2, -14, bw - 4, 2);
      if (isTide) { // gilt wave on the spine — the clue in plain sight
        c.strokeStyle = "#ffd977"; c.lineWidth = 2;
        c.beginPath();
        for (let px = -bw / 2 + 2; px <= bw / 2 - 2; px += 2)
          c.lineTo(px, -bh / 2 + Math.sin(px * 0.9) * 3);
        c.stroke();
        glow(c, 0, -bh / 2, 26, `rgba(255,217,119,${0.16 + Math.sin(t / 600) * 0.07})`);
      }
      c.restore();
      bx += bw + 3; i++;
      if (seeded(shelf * 40 + i * 9) > 0.9) bx += 16; // gap
    }
    c.fillStyle = "#3d2817"; c.fillRect(x - 4, sy + 96, w + 8, 10);
    c.fillStyle = "rgba(255,210,150,0.13)"; c.fillRect(x - 4, sy + 96, w + 8, 2);
  }
  // little brass telescope on top shelf end
  c.save(); c.translate(x + w - 44, y + 74); c.rotate(-0.5);
  c.fillStyle = "#b08a3e"; c.fillRect(-30, -6, 58, 12);
  c.fillStyle = "#8a6a2c"; c.fillRect(20, -8, 12, 16);
  c.restore();
}

function drawClock(c, S, t) {
  const x = 318, y = 118, w = 104, h = 424;
  const wood = c.createLinearGradient(x, 0, x + w, 0);
  wood.addColorStop(0, "#4a2f1a"); wood.addColorStop(0.5, "#5f3d22"); wood.addColorStop(1, "#3c2614");
  c.fillStyle = wood; rr(c, x, y, w, h, 8); c.fill();
  c.fillStyle = "#2e1c0e"; rr(c, x - 8, y - 16, w + 16, 26, 6); c.fill();
  c.fillStyle = "#b08a3e";
  [-2, w / 2 - 5, w - 8].forEach((fx) => { c.beginPath(); c.arc(x + fx + 5, y - 24, 7, 0, 7); c.fill(); });
  // face
  const cx = x + w / 2, cy = y + 74, r = 42;
  c.fillStyle = "#e9dfc8"; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
  c.strokeStyle = "#b08a3e"; c.lineWidth = 5; c.stroke();
  c.fillStyle = "#33302a"; c.font = "bold 13px Georgia"; c.textAlign = "center"; c.textBaseline = "middle";
  const numerals = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  numerals.forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    c.fillText(n, cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13));
  });
  const ha = ((S.clockH % 12) + S.clockM / 60) / 12 * Math.PI * 2 - Math.PI / 2;
  const ma = S.clockM / 60 * Math.PI * 2 - Math.PI / 2;
  c.strokeStyle = "#22201c"; c.lineCap = "round";
  c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ha) * 22, cy + Math.sin(ha) * 22); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ma) * 33, cy + Math.sin(ma) * 33); c.stroke();
  c.fillStyle = "#b08a3e"; c.beginPath(); c.arc(cx, cy, 5, 0, 7); c.fill();
  // glass trunk with pendulum
  c.fillStyle = "rgba(10,14,26,0.85)"; rr(c, x + 16, y + 140, w - 32, 196, 6); c.fill();
  c.strokeStyle = "#2e1c0e"; c.lineWidth = 4; rr(c, x + 16, y + 140, w - 32, 196, 6); c.stroke();
  const swing = S.clockSolved ? Math.sin(t / 480) * 0.34 : 0.22; // stopped until solved
  c.save(); c.translate(cx, y + 150); c.rotate(swing);
  c.strokeStyle = "#c9a24d"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 148); c.stroke();
  const bob = c.createRadialGradient(-6, 142, 2, 0, 152, 24);
  bob.addColorStop(0, "#ffe6a3"); bob.addColorStop(1, "#9a742f");
  c.fillStyle = bob; c.beginPath(); c.arc(0, 152, 21, 0, 7); c.fill();
  c.restore();
  c.fillStyle = "rgba(190,215,255,0.10)";
  c.beginPath(); c.moveTo(x + 22, y + 336); c.lineTo(x + 52, y + 140); c.lineTo(x + 72, y + 140); c.lineTo(x + 42, y + 336); c.fill();
  // secret compartment at the base
  const by = y + h - 62;
  if (S.clockSolved) {
    c.fillStyle = "#120c06"; rr(c, x + 12, by, w - 24, 48, 4); c.fill();
    glow(c, cx, by + 24, 44, "rgba(255,205,110,0.30)");
    if (!S.gotKey) drawKeyIcon(c, cx, by + 24, 1.15);
    c.fillStyle = "#241708"; rr(c, x + 8, by + 40, w - 16, 12, 3); c.fill(); // sprung panel
  } else {
    c.strokeStyle = "rgba(0,0,0,0.4)"; c.lineWidth = 2; rr(c, x + 12, by, w - 24, 48, 4); c.stroke();
    c.fillStyle = "#b08a3e"; c.beginPath(); c.arc(cx, by + 24, 4, 0, 7); c.fill();
  }
}

function drawKeyIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.5);
  c.strokeStyle = "#e8c268"; c.lineWidth = 5; c.lineCap = "round";
  c.beginPath(); c.arc(-14, 0, 9, 0, 7); c.stroke();
  c.beginPath(); c.moveTo(-6, 0); c.lineTo(22, 0); c.stroke();
  c.beginPath(); c.moveTo(14, 0); c.lineTo(14, 9); c.stroke();
  c.beginPath(); c.moveTo(22, 0); c.lineTo(22, 11); c.stroke();
  c.restore();
}

function drawPainting(c, S, t) {
  const x = 452, y = 150, w = 86, h = 118;
  c.save();
  c.translate(x + w / 2, y);
  c.rotate(S.paintingTilted ? 0.16 : 0.012);
  c.translate(-w / 2, 0);
  c.fillStyle = "#8a6a2c"; rr(c, -7, -7, w + 14, h + 14, 4); c.fill();
  c.fillStyle = "#c9a24d"; rr(c, -3, -3, w + 6, h + 6, 3); c.fill();
  const sea = c.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, "#274b73"); sea.addColorStop(0.55, "#1d5e63"); sea.addColorStop(1, "#123a44");
  c.fillStyle = sea; c.fillRect(0, 0, w, h);
  // moon + waves + little ship
  c.fillStyle = "#f2e7c4"; c.beginPath(); c.arc(w - 20, 22, 10, 0, 7); c.fill();
  c.strokeStyle = "rgba(220,240,255,0.65)"; c.lineWidth = 2;
  for (let rI = 0; rI < 5; rI++) {
    c.beginPath();
    for (let px = 4; px < w - 4; px += 4)
      c.lineTo(px, 62 + rI * 12 + Math.sin(px * 0.22 + rI * 1.6 + t / 900) * 2.4);
    c.stroke();
  }
  c.fillStyle = "#2c1c10";
  c.beginPath(); c.moveTo(26, 58); c.lineTo(58, 58); c.lineTo(50, 68); c.lineTo(32, 68); c.closePath(); c.fill();
  c.fillRect(40, 30, 3, 28);
  c.fillStyle = "#e9dfc8";
  c.beginPath(); c.moveTo(43, 32); c.lineTo(43, 56); c.lineTo(58, 56); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(40, 34); c.lineTo(40, 56); c.lineTo(28, 56); c.closePath(); c.fill();
  c.restore();
  if (S.paintingTilted) { // chalk arrow revealed behind it
    c.strokeStyle = "rgba(240,240,230,0.8)"; c.lineWidth = 3; c.lineCap = "round";
    c.beginPath(); c.moveTo(x + 6, y + h + 26); c.quadraticCurveTo(x + 44, y + h + 6, x + 84, y + h + 22); c.stroke();
    c.beginPath(); c.moveTo(x + 84, y + h + 22); c.lineTo(x + 70, y + h + 14); c.stroke();
    c.beginPath(); c.moveTo(x + 84, y + h + 22); c.lineTo(x + 72, y + h + 30); c.stroke();
  }
}

function drawVent(c, S) {
  const x = 612, y = 452, w = 96, h = 62;
  c.fillStyle = "#10141f"; rr(c, x - 6, y - 6, w + 12, h + 12, 5); c.fill();
  if (S.ventOpen) {
    c.fillStyle = "#05070d"; c.fillRect(x, y, w, h);
    if (!S.gotFuse) {
      glow(c, x + w / 2, y + h / 2, 40, "rgba(255,190,90,0.35)");
      drawFuseIcon(c, x + w / 2, y + h / 2, 1.1);
    }
    // grille swung down
    c.save(); c.translate(x, y + h + 6); c.rotate(0.5);
    c.fillStyle = "#39415c"; rr(c, 0, 0, w, 16, 3); c.fill(); c.restore();
  } else {
    c.fillStyle = "#39415c"; rr(c, x, y, w, h, 4); c.fill();
    c.fillStyle = "#232a42";
    for (let i = 0; i < 4; i++) rr(c, x + 10, y + 9 + i * 14, w - 20, 7, 3), c.fill();
    c.fillStyle = "#aab4cc";
    [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].forEach(([sx, sy]) => {
      c.beginPath(); c.arc(sx, sy, 3.4, 0, 7); c.fill();
      c.strokeStyle = "#39415c"; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(sx - 2.4, sy); c.lineTo(sx + 2.4, sy); c.stroke();
    });
  }
}
function drawFuseIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.35);
  c.fillStyle = "#c8d2e4"; rr(c, -20, -8, 40, 16, 4); c.fill();
  c.fillStyle = "#8d97b5"; c.fillRect(-24, -5, 6, 10); c.fillRect(18, -5, 6, 10);
  c.fillStyle = "#e08a3c"; c.fillRect(-8, -8, 16, 16);
  c.fillStyle = "#5a3410"; c.font = "bold 9px Georgia"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("5A", 0, 1);
  c.restore();
}

function drawDesk(c, S, t) {
  const x = 792, y = 428, w = 272, h = 118;
  // legs + body
  c.fillStyle = "#2e1c0e";
  c.fillRect(x + 10, y + h - 6, 16, 62); c.fillRect(x + w - 26, y + h - 6, 16, 62);
  const wood = c.createLinearGradient(0, y, 0, y + h);
  wood.addColorStop(0, "#5f3d22"); wood.addColorStop(1, "#422a15");
  c.fillStyle = wood; rr(c, x, y, w, h, 6); c.fill();
  c.fillStyle = "#6e4826"; rr(c, x - 10, y - 14, w + 20, 20, 5); c.fill();
  c.fillStyle = "rgba(255,215,160,0.20)"; c.fillRect(x - 10, y - 14, w + 20, 3);
  // drawer (left) — the second lock
  const dx = x + 22, dy = y + 26, dw = 118, dh = 62;
  if (S.drawerOpen) {
    c.fillStyle = "#150d05"; rr(c, dx, dy, dw, dh, 4); c.fill();
    c.fillStyle = "#4a2f1a"; rr(c, dx - 4, dy + dh - 16, dw + 8, 30, 4); c.fill(); // pulled-out front
    c.fillStyle = "#6e4826"; rr(c, dx - 4, dy + dh - 16, dw + 8, 8, 4); c.fill();
    glow(c, dx + dw / 2, dy + 26, 52, "rgba(255,205,110,0.28)");
    if (!S.gotScrewdriver) drawScrewdriverIcon(c, dx + 36, dy + 30, 1.0);
    if (!S.readChart) drawChartIcon(c, dx + 84, dy + 30, 1.0);
  } else {
    c.fillStyle = "#52351c"; rr(c, dx, dy, dw, dh, 4); c.fill();
    c.strokeStyle = "#2e1c0e"; c.lineWidth = 3; rr(c, dx + 7, dy + 7, dw - 14, dh - 14, 3); c.stroke();
    c.fillStyle = "#c9a24d"; c.beginPath(); c.arc(dx + dw / 2, dy + dh / 2 - 6, 7, 0, 7); c.fill();
    c.fillStyle = "#241708";
    c.beginPath(); c.arc(dx + dw / 2, dy + dh / 2 - 8, 3, 0, 7); c.fill();
    c.fillRect(dx + dw / 2 - 1.8, dy + dh / 2 - 8, 3.6, 9);
  }
  // cupboard (right, flavour)
  c.fillStyle = "#4a2f1a"; rr(c, x + 162, y + 26, 88, 62, 4); c.fill();
  c.strokeStyle = "#2e1c0e"; c.lineWidth = 3; rr(c, x + 169, y + 33, 74, 48, 3); c.stroke();
  c.fillStyle = "#c9a24d"; c.beginPath(); c.arc(x + 176, y + 57, 4.5, 0, 7); c.fill();
  // on the desk: chart papers, ink, candle, globe
  c.save(); c.translate(x + 52, y - 22); c.rotate(-0.06);
  c.fillStyle = "#e6dcc0"; c.fillRect(-42, -12, 84, 30);
  c.strokeStyle = "#8a7a52"; c.lineWidth = 1.4;
  c.beginPath(); c.arc(-16, 3, 11, 0, 7); c.stroke();
  c.beginPath(); c.moveTo(2, -6); c.quadraticCurveTo(20, 2, 36, -4); c.stroke();
  c.beginPath(); c.moveTo(2, 4); c.lineTo(34, 4); c.stroke();
  c.beginPath(); c.moveTo(2, 11); c.lineTo(28, 11); c.stroke();
  star(c, 30, -6, 4, "#b08a3e");
  c.restore();
  // candle with flicker
  const cxp = x + 196, cyp = y - 14;
  glow(c, cxp, cyp - 34, 92 + Math.sin(t / 130) * 8, "rgba(255,180,80,0.34)");
  c.fillStyle = "#e9dfc8"; rr(c, cxp - 8, cyp - 30, 16, 30, 3); c.fill();
  c.fillStyle = "#8a6a2c"; c.beginPath(); c.ellipse(cxp, cyp + 1, 15, 4.5, 0, 0, 7); c.fill();
  const fl2 = Math.sin(t / 110) * 2.2;
  c.fillStyle = "#ffca6a";
  c.beginPath(); c.ellipse(cxp + fl2, cyp - 40, 5.5, 11, fl2 * 0.04, 0, 7); c.fill();
  c.fillStyle = "#fff3cf";
  c.beginPath(); c.ellipse(cxp + fl2, cyp - 37, 2.6, 6, 0, 0, 7); c.fill();
  // globe
  const gx = x + 244, gy = y - 44;
  c.strokeStyle = "#8a6a2c"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(gx, gy + 26); c.lineTo(gx, y - 12); c.stroke();
  c.beginPath(); c.ellipse(gx, y - 12, 17, 4.5, 0, 0, 7); c.stroke();
  c.save(); c.translate(gx, gy); c.rotate(0.41 + (S.globeSpin || 0));
  const gg = c.createRadialGradient(-9, -10, 3, 0, 0, 30);
  gg.addColorStop(0, "#7fb2d9"); gg.addColorStop(1, "#2c5e8a");
  c.fillStyle = gg; c.beginPath(); c.arc(0, 0, 28, 0, 7); c.fill();
  c.fillStyle = "#7fae6a";
  c.beginPath(); c.ellipse(-9, -8, 11, 7, 0.5, 0, 7); c.fill();
  c.beginPath(); c.ellipse(10, 9, 9, 6, -0.4, 0, 7); c.fill();
  c.beginPath(); c.ellipse(13, -13, 6, 4, 0.2, 0, 7); c.fill();
  c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 1.2;
  c.beginPath(); c.ellipse(0, 0, 28, 10, 0, 0, 7); c.stroke();
  c.restore();
  c.strokeStyle = "#c9a24d"; c.lineWidth = 3;
  c.beginPath(); c.arc(gx, gy, 31, -0.4, 2.2); c.stroke();
}
function drawScrewdriverIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(0.6);
  c.fillStyle = "#a83232"; rr(c, -24, -6, 26, 12, 5); c.fill();
  c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(-22, -4, 22, 3);
  c.fillStyle = "#c8d2e4"; c.fillRect(2, -2.4, 24, 4.8);
  c.fillStyle = "#8d97b5"; c.fillRect(24, -3.4, 5, 6.8);
  c.restore();
}
function drawChartIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.12);
  c.fillStyle = "#e6dcc0"; rr(c, -17, -22, 34, 44, 3); c.fill();
  c.strokeStyle = "#8a7a52"; c.lineWidth = 1.6; rr(c, -17, -22, 34, 44, 3); c.stroke();
  star(c, -7, -12, 5, "#b08a3e"); star(c, 8, -4, 4, "#b08a3e"); star(c, -4, 8, 4.5, "#b08a3e");
  c.strokeStyle = "#8a7a52"; c.setLineDash([3, 3]);
  c.beginPath(); c.moveTo(-7, -12); c.lineTo(8, -4); c.lineTo(-4, 8); c.stroke();
  c.setLineDash([]);
  c.restore();
}

function drawFuseBox(c, S, t) {
  const x = 1096, y = 252, w = 52, h = 74;
  c.fillStyle = "#1a2138"; rr(c, x - 5, y - 5, w + 10, h + 10, 6); c.fill();
  c.fillStyle = "#39415c"; rr(c, x, y, w, h, 5); c.fill();
  c.fillStyle = "#e8c268"; c.font = "bold 17px Georgia"; c.textAlign = "center";
  c.fillText("⚡", x + w / 2, y + 24);
  if (S.fuseIn) {
    drawFuseIcon(c, x + w / 2, y + 48, 0.85);
    glow(c, x + w / 2, y + 48, 34, `rgba(120,255,170,${0.25 + Math.sin(t / 400) * 0.1})`);
    c.fillStyle = "#7dffb0"; c.beginPath(); c.arc(x + w / 2, y + h - 10, 4, 0, 7); c.fill();
  } else {
    c.fillStyle = "#141a2e"; rr(c, x + 8, y + 36, w - 16, 22, 4); c.fill();
    c.fillStyle = "#5a6480"; c.font = "10px Georgia";
    c.fillText("NO FUSE", x + w / 2, y + 51);
    if (Math.sin(t / 300) > 0.2) { c.fillStyle = "#ff6a5e"; c.beginPath(); c.arc(x + w / 2, y + h - 10, 4, 0, 7); c.fill(); }
  }
}

function drawVaultDoor(c, S, t) {
  const x = 1168, y = 150, w = 104, h = 392;
  // frame + light spill when open
  c.fillStyle = "#11172a"; rr(c, x - 12, y - 12, w + 24, h + 12, 10); c.fill();
  if (S.doorOpen) {
    const spill = c.createLinearGradient(x, 0, x + w, 0);
    spill.addColorStop(0, "#ffe9b0"); spill.addColorStop(1, "#ffb84d");
    c.fillStyle = spill; rr(c, x, y, w, h, 6); c.fill();
    glow(c, x + w / 2, y + h / 2, 230, "rgba(255,205,110,0.4)");
    c.fillStyle = "rgba(120,70,10,0.55)";
    c.font = "bold 15px Georgia"; c.textAlign = "center";
    c.fillText("FREEDOM →", x + w / 2, y + h / 2);
    // door swung toward viewer (edge-on slab at left)
    c.fillStyle = "#4c5878"; rr(c, x - 26, y + 6, 30, h - 12, 5); c.fill();
    c.fillStyle = "#39415c"; rr(c, x - 26, y + 6, 10, h - 12, 5); c.fill();
    return;
  }
  const steel = c.createLinearGradient(x, 0, x + w, 0);
  steel.addColorStop(0, "#5a6480"); steel.addColorStop(0.45, "#78839e"); steel.addColorStop(1, "#454f6a");
  c.fillStyle = steel; rr(c, x, y, w, h, 8); c.fill();
  c.strokeStyle = "#2c3348"; c.lineWidth = 3; rr(c, x + 9, y + 9, w - 18, h - 18, 6); c.stroke();
  // rivets
  c.fillStyle = "#39415c";
  for (let i = 0; i < 7; i++) {
    c.beginPath(); c.arc(x + 16, y + 26 + i * 56, 4, 0, 7); c.fill();
    c.beginPath(); c.arc(x + w - 16, y + 26 + i * 56, 4, 0, 7); c.fill();
  }
  // porthole
  const px = x + w / 2, py = y + 84;
  c.fillStyle = "#141a2e"; c.beginPath(); c.arc(px, py, 27, 0, 7); c.fill();
  c.strokeStyle = "#c9a24d"; c.lineWidth = 5; c.stroke();
  c.fillStyle = "#1d2c5e"; c.beginPath(); c.arc(px, py, 22, 0, 7); c.fill();
  star(c, px - 8, py - 6, 4, "#ffe9a8"); star(c, px + 9, py + 7, 3, "#ffe9a8");
  c.fillStyle = "rgba(190,215,255,0.18)";
  c.beginPath(); c.moveTo(px - 18, py + 16); c.lineTo(px + 2, py - 20); c.lineTo(px + 12, py - 20); c.lineTo(px - 8, py + 16); c.fill();
  // wheel handle
  const wx = x + w / 2, wy = y + 212;
  c.strokeStyle = "#c9a24d"; c.lineWidth = 7;
  c.beginPath(); c.arc(wx, wy, 30, 0, 7); c.stroke();
  c.lineWidth = 6;
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5;
    c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + Math.cos(a) * 30, wy + Math.sin(a) * 30); c.stroke();
  }
  c.fillStyle = "#8a6a2c"; c.beginPath(); c.arc(wx, wy, 9, 0, 7); c.fill();
  // keypad plate
  const kx = x + w / 2 - 26, ky = y + 272;
  c.fillStyle = "#141a2e"; rr(c, kx, ky, 52, 84, 6); c.fill();
  c.fillStyle = S.fuseIn ? "#0d2b1a" : "#1c1c22"; rr(c, kx + 7, ky + 8, 38, 18, 3); c.fill();
  c.fillStyle = S.fuseIn ? "#7dffb0" : "#555a66";
  c.font = "bold 13px monospace"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(S.fuseIn ? "····" : "----", kx + 26, ky + 18);
  c.fillStyle = S.fuseIn ? "#aab4cc" : "#4a5064";
  for (let rI = 0; rI < 4; rI++) for (let cI = 0; cI < 3; cI++) {
    rr(c, kx + 7 + cI * 14, ky + 32 + rI * 13, 11, 10, 2); c.fill();
  }
  if (S.fuseIn) glow(c, kx + 26, ky + 40, 52, `rgba(125,255,176,${0.14 + Math.sin(t / 500) * 0.05})`);
}

function drawRug(c, S) {
  c.save(); c.translate(660, 592);
  c.fillStyle = "#5e2438";
  c.beginPath(); c.ellipse(0, 0, 252, 40, 0, 0, 7); c.fill();
  c.strokeStyle = "#c9a24d"; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, 0, 236, 34, 0, 0, 7); c.stroke();
  c.strokeStyle = "rgba(201,162,77,0.55)"; c.lineWidth = 2;
  c.beginPath(); c.ellipse(0, 0, 196, 25, 0, 0, 7); c.stroke();
  for (let i = -4; i <= 4; i++) star(c, i * 48, 0, 7, "rgba(255,217,119,0.7)");
  c.restore();
}
function drawPlant(c, t) {
  const x = 1064, y = 542;
  c.fillStyle = "#7a3b2e";
  c.beginPath(); c.moveTo(x - 22, y); c.lineTo(x + 22, y); c.lineTo(x + 15, y + 44); c.lineTo(x - 15, y + 44); c.closePath(); c.fill();
  c.fillStyle = "#93503e"; c.fillRect(x - 25, y - 8, 50, 11);
  c.strokeStyle = "#2e5e3a"; c.lineWidth = 4; c.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.34 + Math.sin(t / 1600 + i) * 0.03;
    const len = 52 + seeded(i * 3) * 34;
    const ex = x + Math.cos(a) * len, ey = y - 8 + Math.sin(a) * len;
    c.beginPath(); c.moveTo(x, y - 8);
    c.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y - 8 + Math.sin(a) * len * 0.7, ex, ey); c.stroke();
    c.fillStyle = i % 2 ? "#3d7a4a" : "#2e5e3a";
    c.save(); c.translate(ex, ey); c.rotate(a + 0.7);
    c.beginPath(); c.ellipse(0, 0, 15, 6, 0, 0, 7); c.fill(); c.restore();
  }
}
function drawChest(c, S) {
  const x = 440, y = 492, w = 108, h = 56;
  c.fillStyle = "#3c2614"; rr(c, x, y, w, h, 5); c.fill();
  c.fillStyle = "#4a2f1a";
  c.beginPath(); c.moveTo(x, y + 6); c.quadraticCurveTo(x + w / 2, y - 26, x + w, y + 6); c.lineTo(x + w, y + 14); c.lineTo(x, y + 14); c.closePath(); c.fill();
  c.fillStyle = "#8a6a2c"; c.fillRect(x + 12, y - 8, 9, h + 8); c.fillRect(x + w - 21, y - 8, 9, h + 8);
  c.fillStyle = "#c9a24d"; rr(c, x + w / 2 - 11, y + 8, 22, 26, 4); c.fill();
  c.fillStyle = "#241708"; c.beginPath(); c.arc(x + w / 2, y + 19, 4, 0, 7); c.fill();
  c.fillRect(x + w / 2 - 2, y + 19, 4, 9);
}

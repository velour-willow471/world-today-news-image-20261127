// "The World Today" — a one-day newspaper front page summing up the world
// news of Friday 27 November 2026, drawn from scratch in pure Node.
// No network, no dependencies, no randomness: every run writes the same
// 1024x1024 PNG bytes to the output directory.
//
// Stories (each verified against at least two reputable sources):
//  1. Kuwait — two Italian technicians killed in a drone strike Kuwait and
//     Italy blame on Iran; Tehran denies any role (Reuters, BBC, CNN, WSJ).
//  2. Gaza — Israeli strikes kill 10 in Gaza; Hamas weighs a response
//     (Reuters, Times of Israel).
//  3. United Kingdom — net migration falls to 77,000, the lowest since 1997
//     (ONS via Reuters, The Times, NYT).
//  4. Ibiza — a diesel tanker capsizes off Ibiza; one dead, 17 crew rescued
//     (BBC, Al Jazeera).
//  5. United States — a Thanksgiving nor'easter lashes the East Coast,
//     hundreds of thousands lose power, the 100th Macy's parade moves to
//     Saturday (WSJ, Reuters, CNN, USA Today).
//  6. France — Gerard Depardieu ordered to stand trial over an alleged
//     2018 rape (BBC, Reuters).
//  Also noted: Black Friday shoppers cautious as inflation bites (Reuters),
//  and Gukesh vs Sindarov draw Game 3 of the chess title match (The Hindu).

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---- palette: warm newsprint, navy ink, signal red -----------------------
const PAPER: [number, number, number] = [247, 242, 231];
const CARD: [number, number, number] = [255, 253, 247];
const INK: [number, number, number] = [22, 26, 46];
const NAVY: [number, number, number] = [20, 38, 77];
const NAVY_DARK: [number, number, number] = [13, 25, 52];
const RED: [number, number, number] = [178, 38, 30];
const GOLD: [number, number, number] = [212, 175, 105];
const GREY: [number, number, number] = [110, 110, 118];
const SKY: [number, number, number] = [168, 205, 232];
const SKY_DARK: [number, number, number] = [120, 165, 205];
const SEA: [number, number, number] = [64, 130, 168];
const SAND: [number, number, number] = [226, 205, 160];
const ORANGE: [number, number, number] = [224, 122, 42];
const GREEN: [number, number, number] = [52, 120, 72];
const WHITE: [number, number, number] = [255, 255, 255];

type RGB = [number, number, number];

// ---- 5x7 pixel font, drawn fresh for this page ---------------------------
// Each glyph is 7 rows; bit 4 (value 16) is the leftmost pixel, bit 0 the
// rightmost. Only capitals, digits and common punctuation are needed:
// every label on the page is set in capitals.
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8],
  "-": [0, 0, 0, 14, 0, 0, 0],
  ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8],
  "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 2, 4, 0, 4],
  "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8],
  "/": [1, 2, 2, 4, 8, 8, 16],
  "&": [12, 18, 20, 8, 21, 18, 13],
  "%": [25, 26, 2, 4, 8, 11, 19],
  '"': [10, 10, 10, 0, 0, 0, 0],
  "+": [0, 4, 4, 14, 4, 4, 0],
  "=": [0, 0, 31, 0, 31, 0, 0],
  "'": [4, 4, 8, 0, 0, 0, 0],
  "•": [0, 0, 12, 12, 12, 0, 0],
};

// ---- tiny raster canvas ---------------------------------------------------
class Canvas {
  data: Buffer;
  constructor() {
    this.data = Buffer.alloc(W * H * 4);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
    this.data[i + 3] = 255;
  }
  fill(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
    }
  }
  frame(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
    this.fill(x, y, w, t, c);
    this.fill(x, y + h - t, w, t, c);
    this.fill(x, y, t, h, c);
    this.fill(x + w - t, y, t, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        const ddx = x - cx;
        const ddy = y - cy;
        if (ddx * ddx + ddy * ddy <= r * r) this.set(x, y, c);
      }
    }
  }
  ring(cx: number, cy: number, r: number, t: number, c: RGB): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++) {
        this.set(
          Math.round(cx + (r + k) * Math.cos(rad)),
          Math.round(cy + (r + k) * Math.sin(rad)),
          c,
        );
      }
    }
  }
  // Filled triangle, scanline by scanline.
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      const edges: Array<[number, number, number, number]> = [
        [x0, y0, x1, y1],
        [x1, y1, x2, y2],
        [x2, y2, x0, y0],
      ];
      for (const [ax, ay, bx, by] of edges) {
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      if (xs.length >= 2) {
        const lo = Math.round(Math.min(...xs));
        const hi = Math.round(Math.max(...xs));
        for (let x = lo; x <= hi; x++) this.set(x, y, c);
      }
    }
  }
}

// ---- text -----------------------------------------------------------------
function glyphWidth(scale: number): number {
  return 6 * scale;
}
function textWidth(s: string, scale: number): number {
  return s.length * glyphWidth(scale) - scale;
}
function drawText(cv: Canvas, s: string, x: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let i = 0; i < up.length; i++) {
    const g = FONT[up[i]] ?? FONT["?"];
    const ox = x + i * glyphWidth(scale);
    for (let row = 0; row < 7; row++) {
      const bits = g[row];
      for (let col = 0; col < 5; col++) {
        if (bits & (16 >> col)) {
          cv.fill(ox + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
  }
}
function drawTextCentered(cv: Canvas, s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(cv, s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}
function wrapText(s: string, maxWidth: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur === "" ? w : cur + " " + w;
    if (textWidth(trial, scale) <= maxWidth) {
      cur = trial;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function drawPara(cv: Canvas, s: string, x: number, y: number, maxWidth: number, scale: number, c: RGB, leading: number): number {
  const lines = wrapText(s, maxWidth, scale);
  lines.forEach((ln, i) => drawText(cv, ln, x, y + i * leading, scale, c));
  return y + lines.length * leading;
}

// ---- PNG encoding (stdlib only) -------------------------------------------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(cv: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    cv.data.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- small scene illustrations, one per story -----------------------------
// Each draws inside a box (x, y, w, h) with simple flat shapes.

function iconDrone(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fill(x, y, w, h, SKY);
  cv.disc(x + Math.floor(w * 0.78), y + Math.floor(h * 0.22), 26, GOLD);
  // distant radar arcs
  cv.ring(x + 30, y + h - 46, 16, 3, SKY_DARK);
  cv.ring(x + 30, y + h - 46, 26, 3, SKY_DARK);
  cv.ring(x + 30, y + h - 46, 36, 3, SKY_DARK);
  // ground
  cv.fill(x, y + h - 26, w, 26, SAND);
  cv.fill(x, y + h - 26, w, 4, [200, 175, 128]);
  // radar mast
  cv.fill(x + 26, y + h - 62, 8, 40, INK);
  cv.disc(x + 30, y + h - 66, 7, RED);
  // drone body
  const cx = x + Math.floor(w * 0.55);
  const cy = y + Math.floor(h * 0.42);
  cv.fill(cx - 34, cy - 8, 68, 16, INK);
  cv.fill(cx - 14, cy - 16, 28, 10, INK);
  cv.disc(cx, cy - 18, 5, RED);
  // arms + rotors
  cv.line(cx - 30, cy - 4, cx - 52, cy - 22, INK);
  cv.line(cx + 30, cy - 4, cx + 52, cy - 22, INK);
  cv.line(cx - 30, cy + 4, cx - 52, cy + 22, INK);
  cv.line(cx + 30, cy + 4, cx + 52, cy + 22, INK);
  cv.fill(cx - 66, cy - 26, 28, 5, INK);
  cv.fill(cx + 38, cy - 26, 28, 5, INK);
  cv.fill(cx - 66, cy + 20, 28, 5, INK);
  cv.fill(cx + 38, cy + 20, 28, 5, INK);
  // warning burst
  cv.disc(cx + 96, cy + 34, 10, ORANGE);
  cv.disc(cx + 96, cy + 34, 5, GOLD);
}

function iconGaza(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fill(x, y, w, h, SKY);
  cv.disc(x + Math.floor(w * 0.8), y + 30, 22, ORANGE);
  // skyline, one tower broken
  cv.fill(x + 8, y + h - 78, 34, 78, [120, 124, 140]);
  cv.fill(x + 48, y + h - 104, 36, 104, [88, 92, 110]);
  cv.tri(x + 48, y + h - 104, x + 66, y + h - 122, x + 84, y + h - 104, [88, 92, 110]);
  cv.fill(x + 90, y + h - 60, 30, 60, [120, 124, 140]);
  cv.fill(x + 126, y + h - 88, 34, 88, [88, 92, 110]);
  // windows
  for (let wy = y + h - 96; wy < y + h - 12; wy += 14) {
    for (let wx = x + 14; wx < x + 36; wx += 12) cv.fill(wx, wy, 5, 6, GOLD);
  }
  for (let wy = y + h - 80; wy < y + h - 12; wy += 14) {
    for (let wx = x + 132; wx < x + 154; wx += 12) cv.fill(wx, wy, 5, 6, GOLD);
  }
  // smoke
  cv.disc(x + 66, y + h - 132, 10, [200, 200, 205]);
  cv.disc(x + 74, y + h - 146, 13, [210, 210, 214]);
  cv.disc(x + 86, y + h - 158, 9, [220, 220, 224]);
  cv.fill(x, y + h - 10, w, 10, [70, 74, 92]);
}

function iconMigration(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fill(x, y, w, h, [214, 230, 214]);
  // falling bars: 2023 peak, then down to 77,000
  const base = y + h - 24;
  const bars: Array<[number, number, RGB]> = [
    [12, 108, RED],
    [44, 82, ORANGE],
    [76, 52, [90, 120, 160]],
    [108, 22, GREEN],
  ];
  for (const [bx, bh, bc] of bars) {
    cv.fill(x + bx, base - bh, 26, bh, bc);
  }
  cv.line(x + 8, base, x + w - 8, base, INK);
  // down arrow
  cv.line(x + 20, y + 24, x + w - 30, y + h - 54, RED);
  cv.line(x + w - 30, y + h - 54, x + w - 48, y + h - 58, RED);
  cv.line(x + w - 30, y + h - 54, x + w - 34, y + h - 72, RED);
}

function iconTanker(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fill(x, y, w, h, SKY);
  cv.disc(x + Math.floor(w * 0.82), y + 28, 24, GOLD);
  // sea
  cv.fill(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), SEA);
  cv.fill(x, y + Math.floor(h * 0.55), w, 4, [140, 190, 215]);
  for (let i = 0; i < 4; i++) {
    const wy = y + Math.floor(h * 0.62) + i * 18;
    cv.fill(x + 12 + (i % 2) * 30, wy, 46, 4, [140, 190, 215]);
  }
  // capsized hull: dark hull tilted, keel up
  const hx = x + 34;
  const hy = y + Math.floor(h * 0.52);
  cv.tri(hx, hy + 6, hx + 108, hy - 22, hx + 116, hy + 10, [40, 42, 58]);
  cv.fill(hx + 8, hy - 14, 84, 10, [40, 42, 58]);
  cv.fill(hx + 46, hy - 26, 12, 14, RED);
  // life ring
  cv.ring(x + w - 42, y + h - 34, 13, 5, ORANGE);
  cv.ring(x + w - 42, y + h - 34, 13, 5, WHITE);
  // rescue boat
  cv.fill(x + w - 96, y + h - 46, 52, 10, RED);
  cv.fill(x + w - 88, y + h - 58, 8, 12, INK);
}

function iconStorm(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fill(x, y, w, h, [58, 66, 92]);
  // parade balloon, grounded and sagging
  cv.disc(x + 44, y + 52, 30, RED);
  cv.disc(x + 44, y + 52, 30, RED);
  cv.fill(x + 38, y + 80, 12, 10, [120, 20, 16]);
  cv.line(x + 44, y + 90, x + 44, y + 112, GOLD);
  // storm cloud
  cv.disc(x + w - 66, y + 44, 26, [210, 214, 222]);
  cv.disc(x + w - 92, y + 52, 20, [210, 214, 222]);
  cv.disc(x + w - 40, y + 54, 18, [210, 214, 222]);
  cv.fill(x + w - 104, y + 48, 84, 22, [210, 214, 222]);
  // lightning
  cv.tri(x + w - 74, y + 66, x + w - 58, y + 66, x + w - 70, y + 92, GOLD);
  cv.tri(x + w - 70, y + 92, x + w - 56, y + 92, x + w - 66, y + 116, GOLD);
  // rain
  for (let i = 0; i < 7; i++) {
    const rx = x + 14 + i * 22;
    cv.line(rx, y + h - 66, rx - 6, y + h - 44, SKY);
    cv.line(rx, y + h - 40, rx - 6, y + h - 18, SKY);
  }
  // power lines down
  cv.line(x + 12, y + h - 84, x + w - 12, y + h - 96, INK);
  cv.line(x + w - 60, y + h - 92, x + w - 44, y + h - 60, INK);
  cv.fill(x, y + h - 8, w, 8, [30, 34, 52]);
}

function iconCourt(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fill(x, y, w, h, [226, 220, 205]);
  // courthouse pediment + columns
  cv.tri(x + 16, y + 34, x + w / 2, y + 6, x + w - 16, y + 34, NAVY);
  cv.disc(x + w / 2, y + 22, 6, GOLD);
  for (let i = 0; i < 4; i++) {
    const cx0 = x + 26 + i * Math.floor((w - 52) / 3);
    cv.fill(cx0, y + 40, 12, h - 62, CARD);
    cv.fill(cx0 - 3, y + 36, 18, 6, NAVY);
    cv.fill(cx0 - 3, y + h - 26, 18, 6, NAVY);
  }
  cv.fill(x + 12, y + h - 22, w - 24, 10, NAVY);
  // gavel
  cv.line(x + w - 52, y + h - 44, x + w - 22, y + h - 58, [90, 60, 30]);
  cv.fill(x + w - 58, y + h - 52, 22, 10, [90, 60, 30]);
}

// ---- story card ------------------------------------------------------------
function card(cv: Canvas, x: number, y: number, w: number, h: number, kicker: string, headline: string, body: string, icon: (cv: Canvas, x: number, y: number, w: number, h: number) => void, iconW: number): void {
  cv.fill(x, y, w, h, CARD);
  cv.frame(x, y, w, h, 2, INK);
  const tx = x + 14;
  const tw = w - iconW - 28;
  drawText(cv, kicker, tx, y + 12, 2, RED);
  cv.fill(tx, y + 30, tw, 2, RED);
  const hl = wrapText(headline, tw, 3);
  hl.forEach((ln, i) => drawText(cv, ln, tx, y + 42 + i * 26, 3, INK));
  const bodyY = y + 42 + hl.length * 26 + 6;
  drawPara(cv, body, tx, bodyY, tw, 2, INK, 17);
  icon(cv, x + w - iconW - 8, y + 8, iconW, h - 16);
}

// ---- the front page ---------------------------------------------------------
function drawPage(): Canvas {
  const cv = new Canvas();
  cv.fill(0, 0, W, H, PAPER);
  cv.frame(0, 0, W, H, 6, NAVY);

  // Masthead
  cv.fill(10, 10, W - 20, 108, NAVY);
  cv.fill(10, 10, W - 20, 4, GOLD);
  cv.fill(10, 114, W - 20, 4, GOLD);
  drawTextCentered(cv, "THE WORLD TODAY", W / 2, 26, 7, WHITE);
  drawTextCentered(cv, "FRIDAY 27 NOVEMBER 2026", W / 2, 82, 3, GOLD);
  drawText(cv, "SIX STORIES", 30, 84, 2, [180, 190, 210]);
  drawText(cv, "ONE DAY", W - 30 - textWidth("ONE DAY", 2), 84, 2, [180, 190, 210]);

  // Lead story: Kuwait
  card(
    cv, 22, 132, 980, 252,
    "MIDDLE EAST  •  LEAD STORY",
    "DRONES OVER KUWAIT",
    "Two Italian technicians are killed in a strike Kuwait and Italy blame on Iran. Tehran denies any role in the attack. It is the second such attack blamed on Iran in Kuwait this month.",
    iconDrone, 300,
  );

  // Row 1: Gaza + United Kingdom
  card(
    cv, 22, 396, 484, 196,
    "GAZA",
    "TRUCE UNDER STRAIN",
    "Israeli strikes kill 10 in Gaza, including a senior Hamas official. Hamas weighs its response.",
    iconGaza, 150,
  );
  card(
    cv, 518, 396, 484, 196,
    "UNITED KINGDOM",
    "MIGRATION AT 30-YEAR LOW",
    "Net migration falls to 77,000 in the year to June, the lowest since 1997, official figures show.",
    iconMigration, 150,
  );

  // Row 2: Ibiza + United States storm
  card(
    cv, 22, 604, 484, 196,
    "SPAIN",
    "TANKER CAPSIZES OFF IBIZA",
    "One person dies and 17 crew are rescued after a diesel tanker carrying up to 7,000 tonnes overturns.",
    iconTanker, 150,
  );
  card(
    cv, 518, 604, 484, 196,
    "UNITED STATES",
    "STORM HITS THANKSGIVING",
    "A nor'easter lashes the East Coast, cutting power to hundreds of thousands.",
    iconStorm, 150,
  );

  // Bottom band: France + also today
  cv.fill(22, 812, 980, 150, CARD);
  cv.frame(22, 812, 980, 150, 2, INK);
  drawText(cv, "FRANCE", 36, 824, 2, RED);
  cv.fill(36, 842, 400, 2, RED);
  drawText(cv, "DEPARDIEU TO FACE TRIAL", 36, 854, 3, INK);
  drawPara(
    cv,
    "A French court orders actor Gerard Depardieu to stand trial over an alleged rape in 2018.",
    36, 890, 400, 2, INK, 17,
  );
  iconCourt(cv, 452, 820, 120, 134);
  // divider + also-today column
  cv.fill(596, 824, 2, 126, GREY);
  drawText(cv, "ALSO TODAY", 612, 824, 2, RED);
  let ay = drawPara(
    cv,
    "• Black Friday shoppers cautious as inflation bites.",
    612, 846, 372, 2, INK, 16,
  );
  ay = drawPara(
    cv,
    "• The 100th Macy's parade moves to Saturday.",
    612, ay + 4, 372, 2, INK, 16,
  );
  drawPara(
    cv,
    "• Gukesh, Sindarov draw Game 3 of the chess title match.",
    612, ay + 4, 372, 2, INK, 16,
  );

  // Footer
  drawTextCentered(
    cv,
    "SOURCES: REUTERS  •  BBC  •  CNN  •  NYT  •  THE TIMES  •  27 NOV 2026",
    W / 2, 982, 2, GREY,
  );
  return cv;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG(drawPage());
  writeFileSync(join(outDir, "entry.png"), png);
}

main();

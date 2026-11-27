// The World in One Day — Thursday 26 November 2026.
// A make.fun news-image entry: a program that paints a 1024x1024 newspaper
// front page summing up 26 November 2026 and saves it as /output/entry.png.
// Node 22, standard library only. No network, no clock, no randomness, so
// two runs produce the exact same bytes.
//
// The day's stories, checked against wire reporting of 26 November 2026:
//  - A drone strike on Kuwait kills two Italian technicians; Iran denies it.
//  - Nvidia stops AI server shipments to four Southeast Asian countries.
//  - Houthi forces hit Aramco's Jazan refinery; Saudi ports were hit Wed.
//  - Eurozone leaders pick Spain's Pablo Hernandez de Cos to head the ECB.
//  - Washington unveils new tariffs on 14 trading partners.
//  - The Giza fuel tanker fire toll is confirmed at 31; the driver is held.
//  - The diesel tanker Med Emre capsizes off Ibiza; one crew member dies.
//  - The Bears stun the Lions 39-35 in the Thanksgiving thriller.

import { deflateSync } from 'node:zlib';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------------------
// Raster: one RGBA buffer, 1024 by 1024. Colours are 0xRRGGBB numbers.
// ---------------------------------------------------------------------------

const SIZE = 1024;
const img = new Uint8Array(SIZE * SIZE * 4);

const PAPER = 0xfaf7ef;
const INK = 0x161616;
const RED = 0xb22222;
const NAVY = 0x183460;
const BLUE = 0x1e5a96;
const TEAL = 0x0e6e5f;
const GOLD = 0xb08416;
const GREY = 0x70706a;
const PALE = 0xece7dc;
const WHITE = 0xffffff;
const ORANGE = 0xd46418;

function px(x: number, y: number, c: number): void {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const i = (y * SIZE + x) * 4;
  img[i] = (c >> 16) & 255;
  img[i + 1] = (c >> 8) & 255;
  img[i + 2] = c & 255;
  img[i + 3] = 255;
}

function box(x: number, y: number, w: number, h: number, c: number): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) px(xx, yy, c);
  }
}

function hbar(x0: number, x1: number, y: number, c: number): void {
  for (let x = x0; x <= x1; x++) px(x, y, c);
}

function vbar(x: number, y0: number, y1: number, c: number): void {
  for (let y = y0; y <= y1; y++) px(x, y, c);
}

// Bresenham segment.
function stroke(x0: number, y0: number, x1: number, y1: number, c: number): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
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

function bold(x0: number, y0: number, x1: number, y1: number, w: number, c: number): void {
  for (let d = 0; d < w; d++) {
    stroke(x0, y0 + d, x1, y1 + d, c);
    stroke(x0 + d, y0, x1 + d, y1, c);
  }
}

function blob(cx: number, cy: number, r: number, c: number): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) px(cx + x, cy + y, c);
  }
}

function circ(cx: number, cy: number, r: number, c: number): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    px(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
}

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is seven rows; each row is a 5-bit number,
// bit 4 on the left, bit 0 on the right. Uppercase, digits, punctuation.
// ---------------------------------------------------------------------------

const GLYPH: Record<string, number[]> = {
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
  '0': [14, 17, 19, 21, 25, 17, 14],
  '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 6, 8, 16, 31],
  '3': [31, 2, 4, 2, 1, 17, 14],
  '4': [2, 6, 10, 18, 31, 2, 2],
  '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [6, 8, 16, 30, 17, 17, 14],
  '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 12, 12],
  ',': [0, 0, 0, 0, 12, 4, 8],
  ':': [0, 12, 12, 0, 12, 12, 0],
  ';': [0, 12, 12, 0, 12, 4, 8],
  '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 6, 4, 0, 4],
  '-': [0, 0, 0, 14, 0, 0, 0],
  '/': [1, 2, 2, 4, 8, 8, 16],
  '(': [2, 4, 8, 8, 8, 4, 2],
  ')': [8, 4, 2, 2, 2, 4, 8],
  '%': [25, 26, 2, 4, 8, 11, 19],
  "'": [4, 4, 8, 0, 0, 0, 0],
  '"': [10, 10, 0, 0, 0, 0, 0],
  '&': [12, 18, 20, 8, 21, 18, 13],
  '+': [0, 4, 4, 31, 4, 4, 0],
  '=': [0, 0, 31, 0, 31, 0, 0],
  $: [4, 15, 20, 14, 5, 30, 4],
};

function glyphWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function text(s: string, x: number, y: number, scale: number, c: number): void {
  let cx = x;
  for (const ch of s) {
    const rows = GLYPH[ch] ?? GLYPH[' '];
    for (let r = 0; r < 7; r++) {
      const bits = rows[r];
      for (let col = 0; col < 5; col++) {
        if ((bits >> (4 - col)) & 1) {
          box(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function centre(s: string, cx: number, y: number, scale: number, c: number): void {
  text(s, cx - Math.floor(glyphWidth(s, scale) / 2), y, scale, c);
}

// Greedy word wrap to a pixel width.
function fold(s: string, maxWidth: number, scale: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : cur + ' ' + w;
    if (glyphWidth(next, scale) <= maxWidth) {
      cur = next;
    } else {
      if (cur !== '') lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------
// PNG writer: RGBA, no filtering, zlib level 9, CRC32.
// ---------------------------------------------------------------------------

const TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  TABLE[n] = c >>> 0;
}

function crc(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function be32(n: number): Buffer {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n, 0);
  return b;
}

function chunk(kind: string, data: Buffer): Buffer {
  const kindBuf = Buffer.from(kind, 'ascii');
  return Buffer.concat([
    be32(data.length),
    kindBuf,
    data,
    be32(crc(Buffer.concat([kindBuf, data]))),
  ]);
}

function toPNG(): Buffer {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(SIZE, 0);
  head.writeUInt32BE(SIZE, 4);
  head[8] = 8; // bit depth
  head[9] = 6; // colour type RGBA
  head[10] = 0;
  head[11] = 0;
  head[12] = 0;

  const raw = Buffer.alloc(SIZE * (1 + SIZE * 4));
  for (let y = 0; y < SIZE; y++) {
    raw[y * (1 + SIZE * 4)] = 0; // filter: none
    Buffer.from(img.buffer, y * SIZE * 4, SIZE * 4).copy(raw, y * (1 + SIZE * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Pictograms: one small drawing per story.
// ---------------------------------------------------------------------------

function drone(x: number, y: number): void {
  // Quadcopter from the side: body, two rotor arms, spinning rotors.
  box(x + 30, y + 30, 28, 14, INK);
  stroke(x + 30, y + 30, x + 10, y + 14, INK);
  stroke(x + 58, y + 30, x + 78, y + 14, INK);
  bold(x + 2, y + 12, x + 18, y + 12, 3, INK);
  bold(x + 70, y + 12, x + 86, y + 12, 3, INK);
  blob(x + 10, y + 12, 2, INK);
  blob(x + 78, y + 12, 2, INK);
  // Payload slung below the body.
  stroke(x + 40, y + 44, x + 40, y + 52, INK);
  box(x + 36, y + 52, 16, 10, RED);
  // Motion lines.
  hbar(x + 6, x + 82, y + 70, GREY);
  hbar(x + 14, x + 74, y + 76, GREY);
}

function chip(x: number, y: number): void {
  // AI chip with a lightning bolt and a red stop bar.
  box(x + 24, y + 20, 40, 40, NAVY);
  box(x + 33, y + 29, 22, 22, BLUE);
  for (let i = 0; i < 4; i++) {
    const p = 28 + i * 11;
    box(x + p, y + 10, 4, 10, NAVY);
    box(x + p, y + 60, 4, 10, NAVY);
    box(x + 10, y + p, 10, 4, NAVY);
    box(x + 68, y + p, 10, 4, NAVY);
  }
  bold(x + 46, y + 30, x + 40, y + 42, 3, GOLD);
  bold(x + 40, y + 42, x + 50, y + 42, 3, GOLD);
  bold(x + 50, y + 42, x + 42, y + 52, 3, GOLD);
  bold(x + 58, y + 14, x + 78, y + 34, 4, RED);
}

function refinery(x: number, y: number): void {
  // Refinery towers with a flame on the tallest stack.
  box(x + 12, y + 30, 14, 44, NAVY);
  box(x + 32, y + 18, 14, 56, NAVY);
  box(x + 52, y + 38, 20, 36, BLUE);
  box(x + 56, y + 30, 12, 8, BLUE);
  stroke(x + 39, y + 18, x + 33, y + 6, ORANGE);
  stroke(x + 39, y + 18, x + 45, y + 6, ORANGE);
  stroke(x + 39, y + 18, x + 39, y + 2, ORANGE);
  blob(x + 39, y + 8, 2, RED);
  hbar(x + 6, x + 82, y + 74, INK);
}

function bank(x: number, y: number): void {
  // Central bank: pediment roof, three columns, steps.
  stroke(x + 44, y + 8, x + 10, y + 26, NAVY);
  stroke(x + 44, y + 8, x + 78, y + 26, NAVY);
  hbar(x + 10, x + 78, y + 26, NAVY);
  box(x + 40, y + 14, 8, 8, GOLD);
  for (let i = 0; i < 3; i++) {
    box(x + 18 + i * 22, y + 30, 8, 34, NAVY);
  }
  box(x + 10, y + 64, 68, 5, NAVY);
  box(x + 6, y + 70, 76, 4, NAVY);
}

function percent(x: number, y: number): void {
  // Big percent sign with a rising arrow: tariffs going up.
  text('%', x + 8, y + 6, 6, RED);
  bold(x + 66, y + 58, x + 66, y + 26, 4, INK);
  stroke(x + 66, y + 26, x + 56, y + 38, INK);
  stroke(x + 66, y + 26, x + 76, y + 38, INK);
}

function flame(x: number, y: number): void {
  // Road fire: flame above a highway with two cars.
  stroke(x + 44, y + 44, x + 30, y + 18, ORANGE);
  stroke(x + 44, y + 44, x + 58, y + 18, ORANGE);
  stroke(x + 44, y + 44, x + 44, y + 8, ORANGE);
  blob(x + 44, y + 26, 5, RED);
  hbar(x + 6, x + 82, y + 52, INK);
  hbar(x + 6, x + 82, y + 58, INK);
  box(x + 12, y + 60, 22, 10, NAVY);
  box(x + 54, y + 60, 22, 10, NAVY);
  blob(x + 18, y + 72, 3, INK);
  blob(x + 28, y + 72, 3, INK);
  blob(x + 60, y + 72, 3, INK);
  blob(x + 70, y + 72, 3, INK);
}

function ship(x: number, y: number): void {
  // Tanker listing to one side: capsized off Ibiza.
  stroke(x + 10, y + 46, x + 78, y + 34, NAVY);
  stroke(x + 10, y + 46, x + 16, y + 62, NAVY);
  stroke(x + 78, y + 34, x + 72, y + 50, NAVY);
  stroke(x + 16, y + 62, x + 72, y + 50, NAVY);
  box(x + 52, y + 22, 10, 14, NAVY);
  for (let i = 0; i < 3; i++) {
    const wy = y + 66 + i * 5;
    for (let xx = x; xx < x + 88; xx += 16) {
      stroke(xx, wy, xx + 8, wy + 3, BLUE);
      stroke(xx + 8, wy + 3, xx + 16, wy, BLUE);
    }
  }
}

function football(x: number, y: number): void {
  // American football with laces, plus a motion swoosh.
  blob(x + 44, y + 40, 30, ORANGE);
  blob(x + 44, y + 40, 26, 0x964614);
  stroke(x + 30, y + 40, x + 58, y + 40, WHITE);
  for (let i = -2; i <= 2; i++) {
    vbar(x + 44 + i * 5, y + 34, y + 46, WHITE);
  }
  stroke(x + 8, y + 66, x + 30, y + 58, INK);
  stroke(x + 8, y + 72, x + 34, y + 62, GREY);
}

// ---------------------------------------------------------------------------
// Front page: masthead, date band, lead story, six panels, sport strip.
// ---------------------------------------------------------------------------

interface Panel {
  tag: string;
  head: string;
  sub: string;
  draw: (x: number, y: number) => void;
  hue: number;
}

const PANELS: Panel[] = [
  {
    tag: 'TECH',
    head: 'NVIDIA HALTS AI SERVER SHIPMENTS',
    sub: 'FOUR SE ASIAN NATIONS CUT OFF BY US CURBS',
    draw: chip,
    hue: NAVY,
  },
  {
    tag: 'GULF',
    head: 'HOUTHIS HIT SAUDI OIL REFINERY',
    sub: 'ARAMCO JAZAN PLANT STRUCK; PORTS HIT WED',
    draw: refinery,
    hue: ORANGE,
  },
  {
    tag: 'EUROPE',
    head: "SPAIN'S DE COS TO LEAD THE ECB",
    sub: 'EUROZONE PICKS NEXT CHIEF; LAGARDE EXITS FEB',
    draw: bank,
    hue: BLUE,
  },
  {
    tag: 'TRADE',
    head: 'US TARIFFS HIT 14 TRADING PARTNERS',
    sub: 'CHINA FACES 20%, UP TO 40% IF TRUCE FAILS',
    draw: percent,
    hue: RED,
  },
  {
    tag: 'EGYPT',
    head: 'GIZA FIRE TOLL CONFIRMED AT 31',
    sub: 'FUEL TANKER BLAZE; DRIVER HELD, 21 HURT',
    draw: flame,
    hue: RED,
  },
  {
    tag: 'SPAIN',
    head: 'DIESEL TANKER SINKS OFF IBIZA',
    sub: 'ONE CREW MEMBER DIES; 7,000 TONNES ABOARD',
    draw: ship,
    hue: TEAL,
  },
];

const M = 40;
const CW = SIZE - 2 * M;

function panel(p: Panel, x: number, y: number, w: number, h: number): void {
  box(x, y, w, 2, INK);
  const tx = x + 108;
  const tw = w - 108 - 12;
  text(p.tag, tx, y + 14, 2, p.hue);
  const heads = fold(p.head, tw, 3);
  let hy = y + 36;
  for (const ln of heads.slice(0, 2)) {
    text(ln, tx, hy, 3, INK);
    hy += 24;
  }
  const subs = fold(p.sub, tw, 2);
  let by = hy + 4;
  for (const ln of subs.slice(0, 2)) {
    text(ln, tx, by, 2, GREY);
    by += 16;
  }
  p.draw(x + 10, y + h / 2 - 44);
}

function render(): void {
  box(0, 0, SIZE, SIZE, PAPER);

  // Masthead.
  box(0, 0, SIZE, 10, RED);
  centre('THE WORLD IN ONE DAY', SIZE / 2, 30, 7, INK);
  // Date band.
  box(M, 96, CW, 34, INK);
  centre('THURSDAY, 26 NOVEMBER 2026', SIZE / 2, 104, 3, WHITE);
  box(M, 140, CW, 4, INK);

  // Lead story: Kuwait drone attack.
  const ly = 158;
  text('KUWAIT', M + 16, ly + 14, 2, RED);
  text('DRONE STRIKE KILLS', M + 16, ly + 40, 5, INK);
  text('2 ITALIANS IN KUWAIT', M + 16, ly + 92, 5, INK);
  text('IRAN BLAMED BY ITALY AND KUWAIT; TEHRAN DENIES', M + 16, ly + 144, 2, INK);
  text('RHEINMETALL TECHNICIANS HIT AT AIR DEFENCE SITE', M + 16, ly + 166, 2, GREY);
  // Drone pictogram on the right of the lead.
  const dx = SIZE - M - 300;
  const dy = ly + 20;
  box(dx - 12, dy - 12, 288, 168, PALE);
  drone(dx, dy + 8);
  text('DRONE ATTACK, 26 NOV', dx + 8, dy + 138, 2, GREY);
  box(M, ly + 196, CW, 2, INK);

  // Grid: 2 columns x 3 rows.
  const gw = Math.floor((CW - 24) / 2);
  const gh = 146;
  const gy0 = ly + 216;
  for (let i = 0; i < 6; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    panel(PANELS[i], M + col * (gw + 24), gy0 + row * (gh + 12), gw, gh);
  }

  // Bottom strip: sport.
  const sy = gy0 + 3 * (gh + 12) + 4;
  box(M, sy, CW, 2, INK);
  text('SPORT', M + 108, sy + 14, 2, GOLD);
  text('BEARS STUN LIONS 39-35 IN THANKSGIVING THRILLER', M + 108, sy + 36, 3, INK);
  text('WILLIAMS TO ODUNZE WITH 3 SECONDS LEFT IN DETROIT', M + 108, sy + 64, 2, GREY);
  football(M + 10, sy + 6);

  // Footer.
  centre('COMPILED FROM WIRE REPORTS  -  ALL TIMES UTC', SIZE / 2, SIZE - 26, 1, GREY);
}

// ---------------------------------------------------------------------------
// Run.
// ---------------------------------------------------------------------------

render();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'entry.png');
writeFileSync(outPath, toPNG());
chmodSync(outPath, 0o644);

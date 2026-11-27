// The World in One Day — Thursday 26 November 2026.
// A make.fun news-image entry: draws a 1024x1024 newspaper front page that
// sums up 26 November 2026 world news and writes it to /output/entry.png.
// Node 22, standard library only. No network, no clock, no randomness:
// every run draws the same pixels and writes the same bytes.
//
// Headlines verified against wire reports of 26 November 2026:
//  - Iranian drone attack on Kuwait kills two Italian technicians; Iran denies.
//  - Nvidia halts AI server shipments to four Southeast Asian nations.
//  - Houthis attack Aramco's Jazan refinery; ports hit a day earlier.
//  - Eurozone picks Spain's Pablo Hernandez de Cos as next ECB president.
//  - US unveils new tariffs on 14 trading partners; China faces 20%.
//  - Giza fuel tanker fire toll confirmed at 31; driver detained.
//  - Diesel tanker Med Emre capsizes off Ibiza; one crew member dies.
//  - Bears stun Lions 39-35 in the Thanksgiving thriller.

import { deflateSync } from 'node:zlib';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------------------
// Canvas: a plain RGBA buffer, 1024 x 1024.
// ---------------------------------------------------------------------------

const W = 1024;
const H = 1024;
const buf = new Uint8Array(W * H * 4);

type RGB = [number, number, number];

const PAPER: RGB = [250, 247, 239];
const INK: RGB = [22, 22, 22];
const RED: RGB = [178, 34, 34];
const NAVY: RGB = [24, 52, 96];
const BLUE: RGB = [30, 90, 150];
const TEAL: RGB = [14, 110, 95];
const GOLD: RGB = [176, 132, 22];
const GREY: RGB = [112, 112, 106];
const PALE: RGB = [236, 231, 220];
const WHITE: RGB = [255, 255, 255];
const ORANGE: RGB = [212, 100, 24];
const GREEN: RGB = [46, 125, 50];

function put(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
  buf[i + 3] = 255;
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) put(xx, yy, c);
  }
}

function hline(x0: number, x1: number, y: number, c: RGB): void {
  for (let x = x0; x <= x1; x++) put(x, y, c);
}

function vline(x: number, y0: number, y1: number, c: RGB): void {
  for (let y = y0; y <= y1; y++) put(x, y, c);
}

// Bresenham line.
function seg(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    put(x, y, c);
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

function thick(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  for (let d = 0; d < t; d++) {
    seg(x0, y0 + d, x1, y1 + d, c);
    seg(x0 + d, y0, x1 + d, y1, c);
  }
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) put(cx + x, cy + y, c);
  }
}

function ring(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    put(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
}

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Uppercase, digits and common punctuation.
// Each glyph is 7 rows of 5 bits, joined with '/'.
// ---------------------------------------------------------------------------

const FONT: Record<string, string> = {
  A: '01110/10001/10001/11111/10001/10001/10001',
  B: '11110/10001/10001/11110/10001/10001/11110',
  C: '01110/10001/10000/10000/10000/10001/01110',
  D: '11110/10001/10001/10001/10001/10001/11110',
  E: '11111/10000/10000/11110/10000/10000/11111',
  F: '11111/10000/10000/11110/10000/10000/10000',
  G: '01110/10001/10000/10111/10001/10001/01111',
  H: '10001/10001/10001/11111/10001/10001/10001',
  I: '01110/00100/00100/00100/00100/00100/01110',
  J: '00111/00010/00010/00010/00010/10010/01100',
  K: '10001/10010/10100/11000/10100/10010/10001',
  L: '10000/10000/10000/10000/10000/10000/11111',
  M: '10001/11011/10101/10101/10001/10001/10001',
  N: '10001/11001/10101/10011/10001/10001/10001',
  O: '01110/10001/10001/10001/10001/10001/01110',
  P: '11110/10001/10001/11110/10000/10000/10000',
  Q: '01110/10001/10001/10001/10101/10010/01101',
  R: '11110/10001/10001/11110/10100/10010/10001',
  S: '01111/10000/10000/01110/00001/00001/11110',
  T: '11111/00100/00100/00100/00100/00100/00100',
  U: '10001/10001/10001/10001/10001/10001/01110',
  V: '10001/10001/10001/10001/10001/01010/00100',
  W: '10001/10001/10001/10101/10101/11011/10001',
  X: '10001/10001/01010/00100/01010/10001/10001',
  Y: '10001/10001/01010/00100/00100/00100/00100',
  Z: '11111/00001/00010/00100/01000/10000/11111',
  '0': '01110/10001/10011/10101/11001/10001/01110',
  '1': '00100/01100/00100/00100/00100/00100/01110',
  '2': '01110/10001/00001/00110/01000/10000/11111',
  '3': '11111/00010/00100/00010/00001/10001/01110',
  '4': '00010/00110/01010/10010/11111/00010/00010',
  '5': '11111/10000/11110/00001/00001/10001/01110',
  '6': '00110/01000/10000/11110/10001/10001/01110',
  '7': '11111/00001/00010/00100/01000/01000/01000',
  '8': '01110/10001/10001/01110/10001/10001/01110',
  '9': '01110/10001/10001/01111/00001/00010/01100',
  ' ': '00000/00000/00000/00000/00000/00000/00000',
  '.': '00000/00000/00000/00000/00000/01100/01100',
  ',': '00000/00000/00000/00000/01100/00100/01000',
  ':': '00000/01100/01100/00000/01100/01100/00000',
  ';': '00000/01100/01100/00000/01100/00100/01000',
  '!': '00100/00100/00100/00100/00100/00000/00100',
  '?': '01110/10001/00001/00110/00100/00000/00100',
  '-': '00000/00000/00000/01110/00000/00000/00000',
  '/': '00001/00010/00010/00100/01000/01000/10000',
  '(': '00010/00100/01000/01000/01000/00100/00010',
  ')': '01000/00100/00010/00010/00010/00100/01000',
  '%': '11001/11010/00010/00100/01000/01011/10011',
  "'": '00100/00100/01000/00000/00000/00000/00000',
  '"': '01010/01010/00000/00000/00000/00000/00000',
  '&': '01100/10010/10100/01000/10101/10010/01101',
  '+': '00000/00100/00100/11111/00100/00100/00000',
  '=': '00000/00000/11111/00000/11111/00000/00000',
  $: '00100/01111/10100/01110/00101/11110/00100',
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    const glyph = FONT[ch] ?? FONT[' '];
    const rows = glyph.split('/');
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (rows[r][col] === '1') {
          rect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

// Greedy word wrap to a pixel width.
function wrap(s: string, maxWidth: number, scale: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : cur + ' ' + w;
    if (textWidth(next, scale) <= maxWidth) {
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
// PNG encoder: RGBA, filter 0, zlib level 9, standard CRC32.
// ---------------------------------------------------------------------------

const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    Buffer.from(buf.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Story icons: small geometric pictograms, one per story.
// ---------------------------------------------------------------------------

function iconDrone(x: number, y: number): void {
  // Quadcopter seen from the side: body, four rotor arms, spinning rotors.
  rect(x + 30, y + 30, 28, 14, INK); // body
  seg(x + 30, y + 30, x + 10, y + 14, INK); // front arm
  seg(x + 58, y + 30, x + 78, y + 14, INK); // rear arm
  thick(x + 2, y + 12, x + 18, y + 12, 3, INK); // front rotor
  thick(x + 70, y + 12, x + 86, y + 12, 3, INK); // rear rotor
  disc(x + 10, y + 12, 2, INK);
  disc(x + 78, y + 12, 2, INK);
  // Payload hanging below.
  seg(x + 40, y + 44, x + 40, y + 52, INK);
  rect(x + 36, y + 52, 16, 10, RED);
  // Motion lines.
  hline(x + 6, x + 82, y + 70, GREY);
  hline(x + 14, x + 74, y + 76, GREY);
}

function iconChip(x: number, y: number): void {
  // AI chip with a lightning bolt: the export halt.
  rect(x + 24, y + 20, 40, 40, NAVY);
  rect(x + 33, y + 29, 22, 22, BLUE);
  for (let i = 0; i < 4; i++) {
    const p = 28 + i * 11;
    rect(x + p, y + 10, 4, 10, NAVY);
    rect(x + p, y + 60, 4, 10, NAVY);
    rect(x + 10, y + p, 10, 4, NAVY);
    rect(x + 68, y + p, 10, 4, NAVY);
  }
  // Bolt.
  thick(x + 46, y + 30, x + 40, y + 42, 3, GOLD);
  thick(x + 40, y + 42, x + 50, y + 42, 3, GOLD);
  thick(x + 50, y + 42, x + 42, y + 52, 3, GOLD);
  // Red stop bar across the corner.
  thick(x + 58, y + 14, x + 78, y + 34, 4, RED);
}

function iconRefinery(x: number, y: number): void {
  // Refinery towers with a flame on the tallest stack.
  rect(x + 12, y + 30, 14, 44, NAVY); // tower 1
  rect(x + 32, y + 18, 14, 56, NAVY); // tower 2
  rect(x + 52, y + 38, 20, 36, BLUE); // tank
  rect(x + 56, y + 30, 12, 8, BLUE);
  // Flame above tower 2.
  seg(x + 39, y + 18, x + 33, y + 6, ORANGE);
  seg(x + 39, y + 18, x + 45, y + 6, ORANGE);
  seg(x + 39, y + 18, x + 39, y + 2, ORANGE);
  disc(x + 39, y + 8, 2, RED);
  // Ground line.
  hline(x + 6, x + 82, y + 74, INK);
}

function iconBank(x: number, y: number): void {
  // Central bank: pediment roof, three columns, steps.
  seg(x + 44, y + 8, x + 10, y + 26, NAVY);
  seg(x + 44, y + 8, x + 78, y + 26, NAVY);
  hline(x + 10, x + 78, y + 26, NAVY);
  rect(x + 40, y + 14, 8, 8, GOLD); // coin in the pediment
  for (let i = 0; i < 3; i++) {
    rect(x + 18 + i * 22, y + 30, 8, 34, NAVY);
  }
  rect(x + 10, y + 64, 68, 5, NAVY);
  rect(x + 6, y + 70, 76, 4, NAVY);
}

function iconPercent(x: number, y: number): void {
  // Big percent sign with an upward arrow: tariffs rising.
  drawText('%', x + 8, y + 6, 6, RED);
  thick(x + 66, y + 58, x + 66, y + 26, 4, INK);
  seg(x + 66, y + 26, x + 56, y + 38, INK);
  seg(x + 66, y + 26, x + 76, y + 38, INK);
  thick(x + 56, y + 38, x + 58, y + 38, 2, INK);
  thick(x + 74, y + 38, x + 76, y + 38, 2, INK);
}

function iconFlame(x: number, y: number): void {
  // Road fire: flame over a highway with two cars.
  seg(x + 44, y + 44, x + 30, y + 18, ORANGE);
  seg(x + 44, y + 44, x + 58, y + 18, ORANGE);
  seg(x + 44, y + 44, x + 44, y + 8, ORANGE);
  disc(x + 44, y + 26, 5, RED);
  hline(x + 6, x + 82, y + 52, INK);
  hline(x + 6, x + 82, y + 58, INK);
  rect(x + 12, y + 60, 22, 10, NAVY); // car 1
  rect(x + 54, y + 60, 22, 10, NAVY); // car 2
  disc(x + 18, y + 72, 3, INK);
  disc(x + 28, y + 72, 3, INK);
  disc(x + 60, y + 72, 3, INK);
  disc(x + 70, y + 72, 3, INK);
}

function iconShip(x: number, y: number): void {
  // Tanker listing to one side: capsized off Ibiza.
  seg(x + 10, y + 46, x + 78, y + 34, NAVY); // tilted deck
  seg(x + 10, y + 46, x + 16, y + 62, NAVY);
  seg(x + 78, y + 34, x + 72, y + 50, NAVY);
  seg(x + 16, y + 62, x + 72, y + 50, NAVY);
  rect(x + 52, y + 22, 10, 14, NAVY); // stack, tilted with the ship
  // Waves.
  for (let i = 0; i < 3; i++) {
    const wy = y + 66 + i * 5;
    for (let xx = x; xx < x + 88; xx += 16) {
      seg(xx, wy, xx + 8, wy + 3, BLUE);
      seg(xx + 8, wy + 3, xx + 16, wy, BLUE);
    }
  }
}

function iconFootball(x: number, y: number): void {
  // American football with laces.
  disc(x + 44, y + 40, 30, ORANGE);
  disc(x + 44, y + 40, 26, [150, 70, 20]);
  seg(x + 30, y + 40, x + 58, y + 40, WHITE);
  for (let i = -2; i <= 2; i++) {
    vline(x + 44 + i * 5, y + 34, y + 46, WHITE);
  }
  // Motion swoosh.
  seg(x + 8, y + 66, x + 30, y + 58, INK);
  seg(x + 8, y + 72, x + 34, y + 62, GREY);
}

// ---------------------------------------------------------------------------
// Layout: newspaper front page.
// ---------------------------------------------------------------------------

interface Story {
  kicker: string;
  headline: string;
  body: string;
  icon: (x: number, y: number) => void;
  accent: RGB;
}

const STORIES: Story[] = [
  {
    kicker: 'TECH',
    headline: 'NVIDIA HALTS AI SERVER SHIPMENTS',
    body: 'FOUR SE ASIAN NATIONS CUT OFF BY US CURBS',
    icon: iconChip,
    accent: NAVY,
  },
  {
    kicker: 'GULF',
    headline: 'HOUTHIS HIT SAUDI OIL REFINERY',
    body: 'ARAMCO JAZAN PLANT STRUCK; PORTS HIT WED',
    icon: iconRefinery,
    accent: ORANGE,
  },
  {
    kicker: 'EUROPE',
    headline: "SPAIN'S DE COS TO LEAD THE ECB",
    body: 'EUROZONE PICKS NEXT CHIEF; LAGARDE EXITS FEB',
    icon: iconBank,
    accent: BLUE,
  },
  {
    kicker: 'TRADE',
    headline: 'US TARIFFS HIT 14 TRADING PARTNERS',
    body: 'CHINA FACES 20%, UP TO 40% IF TRUCE FAILS',
    icon: iconPercent,
    accent: RED,
  },
  {
    kicker: 'EGYPT',
    headline: 'GIZA FIRE TOLL CONFIRMED AT 31',
    body: 'FUEL TANKER BLAZE; DRIVER HELD, 21 HURT',
    icon: iconFlame,
    accent: RED,
  },
  {
    kicker: 'SPAIN',
    headline: 'DIESEL TANKER SINKS OFF IBIZA',
    body: 'ONE CREW MEMBER DIES; 7,000 TONNES ABOARD',
    icon: iconShip,
    accent: TEAL,
  },
];

const M = 40; // page margin
const CW = W - 2 * M; // content width

function drawPanel(s: Story, x: number, y: number, w: number, h: number): void {
  // Panel frame.
  rect(x, y, w, 2, INK);
  const tx = x + 108;
  const tw = w - 108 - 12;
  drawText(s.kicker, tx, y + 14, 2, s.accent);
  const headLines = wrap(s.headline, tw, 3);
  let hy = y + 36;
  for (const ln of headLines.slice(0, 2)) {
    drawText(ln, tx, hy, 3, INK);
    hy += 24;
  }
  const bodyLines = wrap(s.body, tw, 2);
  let by = hy + 4;
  for (const ln of bodyLines.slice(0, 2)) {
    drawText(ln, tx, by, 2, GREY);
    by += 16;
  }
  s.icon(x + 10, y + h / 2 - 44);
}

function draw(): void {
  rect(0, 0, W, H, PAPER);

  // Masthead.
  rect(0, 0, W, 10, RED);
  drawCentered('THE WORLD IN ONE DAY', W / 2, 30, 7, INK);
  // Date band.
  rect(M, 96, CW, 34, INK);
  drawCentered('THURSDAY, 26 NOVEMBER 2026', W / 2, 104, 3, WHITE);
  rect(M, 140, CW, 4, INK);

  // Lead story: Kuwait drone attack.
  const ly = 158;
  drawText('KUWAIT', M + 16, ly + 14, 2, RED);
  drawText('DRONE STRIKE KILLS', M + 16, ly + 40, 5, INK);
  drawText('2 ITALIANS IN KUWAIT', M + 16, ly + 92, 5, INK);
  drawText('IRAN BLAMED BY ITALY AND KUWAIT; TEHRAN DENIES', M + 16, ly + 144, 2, INK);
  drawText('RHEINMETALL TECHNICIANS HIT AT AIR DEFENCE SITE', M + 16, ly + 166, 2, GREY);
  // Drone icon on the right of the lead.
  const dx = W - M - 300;
  const dy = ly + 20;
  rect(dx - 12, dy - 12, 288, 168, PALE);
  iconDrone(dx, dy + 8);
  drawText('DRONE ATTACK, 26 NOV', dx + 8, dy + 138, 2, GREY);
  rect(M, ly + 196, CW, 2, INK);

  // Grid: 2 columns x 3 rows.
  const gw = Math.floor((CW - 24) / 2);
  const gh = 146;
  const gy0 = ly + 216;
  for (let i = 0; i < 6; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawPanel(STORIES[i], M + col * (gw + 24), gy0 + row * (gh + 12), gw, gh);
  }

  // Bottom strip: sport.
  const sy = gy0 + 3 * (gh + 12) + 4;
  rect(M, sy, CW, 2, INK);
  drawText('SPORT', M + 108, sy + 14, 2, GOLD);
  drawText('BEARS STUN LIONS 39-35 IN THANKSGIVING THRILLER', M + 108, sy + 36, 3, INK);
  drawText('WILLIAMS TO ODUNZE WITH 3 SECONDS LEFT IN DETROIT', M + 108, sy + 64, 2, GREY);
  iconFootball(M + 10, sy + 6);

  // Footer.
  drawCentered('COMPILED FROM WIRE REPORTS  -  ALL TIMES UTC', W / 2, H - 26, 1, GREY);
}

// ---------------------------------------------------------------------------
// Run.
// ---------------------------------------------------------------------------

draw();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'entry.png');
writeFileSync(outPath, encodePNG());
chmodSync(outPath, 0o644);

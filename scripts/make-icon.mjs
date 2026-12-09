// يرسم أيقونة التطبيق (1024، بلا شفافية كما تشترط آبل) وشاشة البداية بألوان التطبيق
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const G = "#0e5a4a", SAND = "#f7efe0", CARD = "#fffaf0", GOLD = "#f2b632", LINE = "#e6dac3";
const star = (cx, cy, r) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(" ")}" fill="${GOLD}"/>`;
};
// مصحف مفتوح على رحل، ونجمة ذهبية فوقه
const art = `
  <path d="M512 360 C430 318 330 300 222 312 V650 C330 638 430 656 512 700 Z" fill="${CARD}"/>
  <path d="M512 360 C594 318 694 300 802 312 V650 C694 638 594 656 512 700 Z" fill="${CARD}"/>
  <path d="M512 360 V700" stroke="${LINE}" stroke-width="10"/>
  <g stroke="${G}" stroke-width="16" stroke-linecap="round" opacity=".35">
    <path d="M282 400 C350 392 410 400 462 420"/><path d="M282 470 C350 462 410 470 462 490"/><path d="M282 540 C350 532 410 540 462 560"/>
    <path d="M742 400 C674 392 614 400 562 420"/><path d="M742 470 C674 462 614 470 562 490"/><path d="M742 540 C674 532 614 540 562 560"/>
  </g>
  <path d="M300 690 L724 850 M724 690 L300 850" stroke="${GOLD}" stroke-width="42" stroke-linecap="round"/>
  ${star(512, 210, 92)}`;

const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="${G}"/>${art}</svg>`;

const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <rect width="2732" height="2732" fill="${SAND}"/>
  <g transform="translate(1016 1016) scale(0.68)"><rect width="1024" height="1024" rx="230" fill="${G}"/>${art}</g></svg>`;

await mkdir("assets", { recursive: true });
await sharp(Buffer.from(icon)).flatten({ background: G }).removeAlpha().png().toFile("assets/icon.png");
await sharp(Buffer.from(splash)).flatten({ background: SAND }).removeAlpha().png().toFile("assets/splash.png");
console.log("assets/icon.png و assets/splash.png");

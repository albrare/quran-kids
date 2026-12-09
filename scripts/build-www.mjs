// يبني مجلد www لتطبيق الآيفون من index.html، ويضمّن داخله ما يلزم ليعمل بلا إنترنت:
// - النص العثماني لكل السور (api.alquran.cloud)
// - أصوات الفاتحة وجزء عمّ بصوت الحصري المعلّم (everyayah.com)
// - خطّي الواجهة والمصحف، وشعار البراري
// التنزيلات تُحفظ في .cache حتى لا تُعاد في كل بناء.
import { mkdir, readFile, writeFile, copyFile, rm, access, stat } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "www");
const CACHE = join(ROOT, ".cache");
const RECITER = "Husary_Muallim_128kbps";
const LOGO = "https://cdn.files.salla.network/theme/610325170/0f1f7d8c-4757-4210-90e0-16a0f7e91a2c-standard.png";
const FONTS = "https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Baloo+Bhaijaan+2:wght@500;700;800&display=swap";
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
// عدد آيات كل سورة (نفس المصفوفة في index.html)
const C = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const OFFLINE_SURAHS = [1, ...Array.from({ length: 37 }, (_, i) => 78 + i)];

const exists = (p) => access(p).then(() => true, () => false);
const p3 = (n) => String(n).padStart(3, "0");

async function get(url, { text = false, tries = 5 } = {}) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return text ? await r.text() : Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (i >= tries) throw new Error(`فشل تنزيل ${url}: ${e.message}`);
      await new Promise((res) => setTimeout(res, 1500 * i));
    }
  }
}
async function cached(name, url) {
  const p = join(CACHE, name);
  if (await exists(p) && (await stat(p)).size > 0) return p;
  await mkdir(dirname(p), { recursive: true });
  await writeFile(p, await get(url));
  return p;
}
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); }));
}

await rm(OUT, { recursive: true, force: true });
await mkdir(join(OUT, "audio"), { recursive: true });
await mkdir(join(OUT, "fonts"), { recursive: true });

// 1) الصفحة: نفس index.html مع تحويل الروابط الخارجية للخطوط والشعار إلى ملفات محلية
let html = await readFile(join(ROOT, "index.html"), "utf8");
const swap = (a, b) => {
  if (html.split(a).length !== 2) throw new Error(`لم أجد النص المطلوب تبديله مرة واحدة: ${a}`);
  html = html.replace(a, b);
};
swap(/<link rel="preconnect" href="https:\/\/fonts.googleapis.com">\r?\n/.exec(html)?.[0] ?? "<<missing preconnect>>", "");
swap(`<link href="${FONTS}" rel="stylesheet">`, `<link href="fonts/fonts.css" rel="stylesheet">`);
swap(`src="${LOGO}"`, `src="logo.png"`);
swap("يحتاج اتصالاً بالإنترنت", "الفاتحة وجزء عمّ بصوت الحصري المعلّم تعمل بلا إنترنت، وباقي السور تحتاج اتصالاً");
await writeFile(join(OUT, "index.html"), html);
await copyFile(await cached("logo.png", LOGO), join(OUT, "logo.png"));

// 2) الخطوط
let css = await get(FONTS, { text: true });
const fontUrls = [...new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g) || [])];
if (!fontUrls.length) throw new Error("لم أجد ملفات الخطوط في CSS");
for (const [i, u] of fontUrls.entries()) {
  const name = `f${i}.woff2`;
  await copyFile(await cached(`fonts/${u.split("/").slice(-2).join("_")}`, u), join(OUT, "fonts", name));
  css = css.split(u).join(name);
}
await writeFile(join(OUT, "fonts", "fonts.css"), css);

// 3) النص العثماني لكل السور، بنفس معالجة index.html (حذف البسملة من أول آية لغير الفاتحة)
const qPath = await cached("quran-uthmani.json", "https://api.alquran.cloud/v1/quran/quran-uthmani");
const surahs = JSON.parse(await readFile(qPath, "utf8")).data.surahs;
if (surahs.length !== 114) throw new Error("عدد السور في النص غير صحيح");
const text = surahs.map((su, k) => {
  const s = k + 1;
  if (su.ayahs.length !== C[k]) throw new Error(`عدد آيات سورة ${s} غير مطابق`);
  return su.ayahs.map((a, i) => {
    let x = a.text.replace(/^﻿/, "");
    if (i === 0 && s !== 1 && x.startsWith("بِسْمِ")) x = x.split(" ").slice(4).join(" ");
    return x;
  });
});
await writeFile(join(OUT, "quran-text.json"), JSON.stringify(text));

// 4) أصوات الفاتحة وجزء عمّ
const files = OFFLINE_SURAHS.flatMap((s) => Array.from({ length: C[s - 1] }, (_, i) => `${p3(s)}${p3(i + 1)}.mp3`));
let done = 0;
await pool(files, 8, async (f) => {
  const p = await cached(`audio/${RECITER}/${f}`, `https://everyayah.com/data/${RECITER}/${f}`);
  await copyFile(p, join(OUT, "audio", f));
  if (++done % 100 === 0) console.log(`الأصوات: ${done}/${files.length}`);
});

let bytes = 0;
for (const f of files) bytes += (await stat(join(OUT, "audio", f))).size;
console.log(`تم: ${files.length} ملف صوتي (${(bytes / 1048576).toFixed(0)} ميجا)، ${fontUrls.length} ملف خط، نص ${text.length} سورة → www/`);

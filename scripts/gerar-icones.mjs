// Gera os ícones PNG do PWA a partir de um SVG, usando o Chromium do Playwright.
// Uso: npm run icones
import { createRequire } from "node:module";
// Playwright pode estar instalado globalmente: rode com NODE_PATH=$(npm root -g)
const { chromium } = createRequire(import.meta.url)("playwright");
import { writeFileSync, mkdirSync } from "node:fs";

const svg = (margem) => {
  const raios = Array.from({ length: 24 }, (_, i) => {
    const a = (i * Math.PI * 2) / 24;
    return `<path d="M${256 + 70 * Math.cos(a)} ${256 + 70 * Math.sin(a)}L${256 + 400 * Math.cos(a)} ${256 + 400 * Math.sin(a)}" stroke="#E8C26A" stroke-opacity=".16" stroke-width="3"/>`;
  }).join("");
  const s = 1 - margem * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><radialGradient id="g" cx="256" cy="256" r="300" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#F6D98A" stop-opacity=".45"/><stop offset=".45" stop-color="#3B4FB0" stop-opacity=".22"/><stop offset="1" stop-color="#070E2A" stop-opacity="0"/></radialGradient>
    <linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2D27A"/><stop offset="1" stop-color="#C99A3E"/></linearGradient></defs>
  <rect width="512" height="512" fill="#070E2A"/>
  <rect width="512" height="512" fill="url(#g)"/>
  ${raios}
  <g transform="translate(256 256) scale(${s}) translate(-256 -256)">
    <circle cx="256" cy="256" r="150" fill="none" stroke="#E8C26A" stroke-opacity=".55" stroke-width="4"/>
    <circle cx="256" cy="256" r="196" fill="none" stroke="#E8C26A" stroke-opacity=".25" stroke-width="3"/>
    <text x="256" y="300" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="150" fill="url(#o)">K</text>
  </g></svg>`;
};

const html = (m, tam) => `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&display=block" rel="stylesheet">
<style>html,body{margin:0;background:#070E2A}svg{display:block;width:${tam}px;height:${tam}px}</style></head>
<body>${svg(m)}</body></html>`;

mkdirSync("public/icons", { recursive: true });
const navegador = await chromium.launch();
const pagina = await navegador.newPage();
for (const [nome, tam, margem] of [
  ["icon-192.png", 192, 0.04],
  ["icon-512.png", 512, 0.04],
  ["icon-maskable-512.png", 512, 0.16],
  ["apple-touch-icon.png", 180, 0.08],
]) {
  await pagina.setViewportSize({ width: tam, height: tam });
  await pagina.setContent(html(margem, tam), { waitUntil: "networkidle" });
  await pagina.evaluate(() => document.fonts.ready);
  writeFileSync(`public/icons/${nome}`, await pagina.screenshot({ omitBackground: false }));
  console.log("gerado", nome);
}
await navegador.close();

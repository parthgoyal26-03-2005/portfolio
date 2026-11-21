const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "C:/Users/pg962/AppData/Local/ms-playwright-go/1.57.0/package");

const projects = [
  { id: "kuru", title: "Kuru", category: "WINDOWS DESKTOP COMPANION", detail: "Electron / React / PixiJS", source: "artifacts/polish-captures/kuru-live.png", bg: "#eee7df", ink: "#28242c", accent: "#bc4b32" },
  { id: "recoverai", title: "RecoverAI", category: "PAYMENT FAILURE WORKFLOWS", detail: "AI-assisted diagnosis / Approval-based recovery / Test mode", source: "public/work/recoverai.webp", bg: "#101817", ink: "#f2f6ef", accent: "#94d6ac" },
  { id: "darkcomms", title: "DarkComms", category: "REAL-TIME CONVERSATIONS", detail: "React / Express / WebSockets / Clerk", source: "public/work/darkcomms-home.webp", bg: "#172028", ink: "#ecf6fa", accent: "#a3c9e6" },
  { id: "planora", title: "Planora", category: "PRODUCTIVITY & PLANNING", detail: "Personal project", source: "public/planora.png", bg: "#e9ecf4", ink: "#202a43", accent: "#526fad" },
  { id: "melody", title: "Melody", category: "MUSIC APPLICATION", detail: "Personal project", source: "public/melody.png", bg: "#1d171f", ink: "#faf0f4", accent: "#e6aac1" },
];

async function main() {
  const output = path.resolve("public/work/covers");
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true });
  const font = (await fs.readFile("app/fonts/Osaka.ttf")).toString("base64");
  try {
    for (const project of projects) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1.5 });
      const source = (await fs.readFile(project.source)).toString("base64");
      const mime = project.source.endsWith("png") ? "image/png" : "image/webp";
      await page.setContent(`<style>@font-face{font-family:Osaka;src:url(data:font/ttf;base64,${font})}*{box-sizing:border-box}body{margin:0;background:${project.bg};color:${project.ink};font-family:Arial,sans-serif;padding:42px 48px}header{height:100px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid ${project.accent}55}h1{font-family:Osaka,Arial;font-weight:400;font-size:62px;margin:0}aside{text-align:right;font-size:15px;line-height:1.8}small{font-size:12px;color:${project.accent}}figure{height:720px;margin:28px 0 0;overflow:hidden;border-radius:5px}img{display:block;width:100%;height:100%;object-fit:${project.id === "kuru" ? "cover" : "contain"};object-position:top}footer{display:flex;justify-content:space-between;margin-top:16px;font-size:12px;color:${project.accent}}</style><header><h1>${project.title}</h1><aside><small>${project.category}</small><br>${project.detail}</aside></header><figure><img alt="" src="data:${mime};base64,${source}"></figure><footer><span>${project.id === "kuru" ? "KURU-WEBSITE.VERCEL.APP" : "PARTH GOYAL / SELECTED WORK"}</span><span>${project.id === "recoverai" ? "TEST-MODE APPLICATION" : "PRODUCT PREVIEW"}</span></footer>`);
      await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); });
      const png = await page.screenshot();
      await sharp(png).resize(1800, 1200).webp({ quality: 94 }).toFile(path.join(output, `${project.id}.webp`));
      await sharp(png).resize(1200, 630, { fit: "contain", background: project.bg }).png().toFile(path.join(output, `${project.id}-og.png`));
      console.log(project.id);
      await page.close();
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

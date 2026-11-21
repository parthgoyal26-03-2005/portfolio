const fs = require("node:fs/promises");
const path = require("node:path");
const { createHash } = require("node:crypto");

// Original upright variable WOFF2, obtained from Fontshare's Satoshi API.
// Self-host for this portfolio only; do not redistribute the binary in Git.
const source = "https://cdn.fontshare.com/wf/NWBQYJIM7GCZ5XWD7D26ARB3VDY55ZRT/K63EV2KZIGKLE7RANQ2U42S6SVHU5RJ7/X6XYTKIVDUW7GZTZPZNN4EUM5KH54KHF.woff2";
const expectedHash = "e739aff9b4d02c264341d6d4872edcda28e79373aeda936f659566a1cd3eb47f";
const destination = path.resolve(__dirname, "../app/fonts/Satoshi-Variable.woff2");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

async function main() {
  try {
    if (hash(await fs.readFile(destination)) === expectedHash) {
      console.log("Official Satoshi WOFF2 is ready (verified, no download needed).");
      return;
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const response = await fetch(source, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Fontshare download failed: ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.toString("ascii", 0, 4) !== "wOF2" || hash(bytes) !== expectedHash) {
    throw new Error("Official font checksum mismatch; review Fontshare's release before updating the source.");
  }
  await fs.mkdir(path.dirname(destination), { recursive: true });
  const temporary = `${destination}.download`;
  await fs.writeFile(temporary, bytes);
  await fs.rename(temporary, destination);
  console.log("Downloaded original Satoshi WOFF2 from Fontshare. License: app/fonts/Satoshi-LICENSE.txt.");
}

main().catch(error => { console.error(error); process.exitCode = 1; });

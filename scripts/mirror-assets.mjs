import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";

const root = process.cwd();
const assetsDir = join(root, "assets");
const remote = "https://mars-coder.cn/";
const assetPattern = /assets\/[A-Za-z0-9_.\-\/]+\.(?:js|css|png|jpe?g|webp|gif|svg|mp3|mp4|woff2?|ttf|ico)/g;
const seen = new Set();

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(path));
    else files.push(path);
  }
  return files;
}

async function download(assetPath) {
  const local = join(root, assetPath);
  if (existsSync(local)) return;
  const response = await fetch(new URL(assetPath, remote));
  if (!response.ok) throw new Error(`${response.status} ${assetPath}`);
  await mkdir(dirname(local), { recursive: true });
  await writeFile(local, Buffer.from(await response.arrayBuffer()));
  console.log(`downloaded ${assetPath}`);
}

for (;;) {
  let added = 0;
  const files = [join(root, "index.html"), ...await listFiles(assetsDir)];
  for (const file of files) {
    const ext = extname(file);
    if (![".html", ".js", ".css"].includes(ext)) continue;
    const content = await readFile(file, "utf8");
    for (const match of content.matchAll(assetPattern)) {
      const assetPath = match[0];
      if (seen.has(assetPath)) continue;
      seen.add(assetPath);
      await download(assetPath);
      added++;
    }
  }
  if (!added) break;
}

console.log(`mirrored ${seen.size} referenced assets into ${basename(assetsDir)}/`);

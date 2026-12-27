// Checks the packages exactly as npm would receive them (run after `pnpm build`):
// pnpm pack → publint --strict, attw --profile esm-only, no "workspace:" ranges,
// README/LICENSE/styles.css present in every tarball, and gzipped bundle size budgets.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";

const root = path.resolve(import.meta.dirname, "..");
const packageNames = ["core", "react", "vue", "svelte", "wc"];
const packages = packageNames.map((n) => `packages/${n}`);
const BUNDLE_BUDGETS_GZ_KB = {
  core: { "dist/index.js": 28, "dist/styles.css": 10 },
  react: { "dist/index.js": 22, "dist/styles.css": 10 },
  vue: { "dist/index.js": 26, "dist/styles.css": 10 },
  svelte: { "dist/index.js": 2, "dist/styles.css": 10 },
  wc: { "dist/index.js": 26, "dist/styles.css": 10 },
};
const out = fs.mkdtempSync(path.join(os.tmpdir(), "cp-pack-"));
const bin = (name) => path.join(root, "node_modules", ".bin", name);
const sizeRows = [];
let failed = 0;

try {
  for (const dir of packages) {
    const before = new Set(fs.readdirSync(out));
    execFileSync("pnpm", ["pack", "--pack-destination", out], {
      cwd: path.join(root, dir),
      stdio: ["ignore", "ignore", "inherit"],
    });
    const tarballName = fs.readdirSync(out).find((f) => !before.has(f));
    const tarball = path.join(out, tarballName);
    console.log(`\n=== ${dir} → ${tarballName}`);

    const steps = [
      ["publint", [bin("publint"), "run", "--strict", tarball]],
      ["attw", [bin("attw"), tarball, "--profile", "esm-only", "--exclude-entrypoints", "styles.css"]],
    ];
    for (const [name, [cmd, ...args]] of steps) {
      try {
        execFileSync(cmd, args, { stdio: "inherit" });
      } catch {
        console.error(`✗ ${name} failed for ${dir}`);
        failed++;
      }
    }

    const manifest = execFileSync("tar", ["-xzOf", tarball, "package/package.json"], { encoding: "utf8" });
    if (manifest.includes("workspace:")) {
      console.error(`✗ ${dir}: packed package.json still has a "workspace:" range`);
      failed++;
    }

    const files = new Set(
      execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" })
        .split("\n")
        .filter(Boolean)
        .map((f) => f.replace(/^package\//, "")),
    );
    for (const required of ["README.md", "LICENSE", "dist/styles.css"]) {
      if (!files.has(required)) {
        console.error(`✗ ${dir}: ${required} is not in the tarball`);
        failed++;
      }
    }

    const name = path.basename(dir);
    const budgets = BUNDLE_BUDGETS_GZ_KB[name];
    for (const [relFile, budgetKb] of Object.entries(budgets)) {
      const fullPath = path.join(root, dir, relFile);
      if (!fs.existsSync(fullPath)) {
        console.error(`✗ ${dir}: missing ${relFile} for bundle size check`);
        failed++;
        continue;
      }
      const buf = fs.readFileSync(fullPath);
      const rawKb = buf.length / 1024;
      const gzKb = gzipSync(buf).length / 1024;
      const ok = gzKb <= budgetKb;
      sizeRows.push({ pkg: name, file: relFile, rawKb, gzKb, budgetKb, ok });
      if (!ok) {
        console.error(`✗ ${dir}: ${relFile} is ${gzKb.toFixed(2)} KB gzipped (budget: ${budgetKb.toFixed(2)} KB)`);
        failed++;
      }
    }
  }
} finally {
  fs.rmSync(out, { recursive: true, force: true });
}

console.log("\n=== Bundle sizes (raw / gzip vs budget) ===");
console.log(
  `${"Package".padEnd(8)} ${"File".padEnd(16)} ${"Raw".padStart(10)} ${"Gzip".padStart(10)} ${"Budget".padStart(10)}  Status`,
);
console.log("-".repeat(66));
for (const r of sizeRows) {
  console.log(
    `${r.pkg.padEnd(8)} ${r.file.padEnd(16)} ${`${r.rawKb.toFixed(2)} KB`.padStart(10)} ${`${r.gzKb.toFixed(2)} KB`.padStart(10)} ${`${r.budgetKb.toFixed(2)} KB`.padStart(10)}  ${r.ok ? "✓" : "✗ OVER"}`,
  );
}

if (failed) process.exit(1);
console.log(`\n✓ all ${packageNames.length} packages passed publint + attw + manifest + bundle size checks`);

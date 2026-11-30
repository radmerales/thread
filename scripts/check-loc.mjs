import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("../src", import.meta.url).pathname;
const LIMIT = 300;
const offenders = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(ts|tsx|css)$/.test(entry)) {
      const lines = readFileSync(path, "utf8").split("\n").length;
      if (lines > LIMIT) offenders.push(`${path.slice(ROOT.length + 1)}: ${lines} lines`);
    }
  }
}

walk(ROOT);

if (offenders.length) {
  console.error(`Files over ${LIMIT} lines:\n${offenders.join("\n")}`);
  process.exit(1);
}
console.log(`All source files are under ${LIMIT} lines.`);

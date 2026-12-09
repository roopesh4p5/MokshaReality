import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const HOOKS_DIR = path.join(ROOT_DIR, ".git", "hooks");
const PRE_PUSH_PATH = path.join(HOOKS_DIR, "pre-push");

const HOOK_CONTENT = `#!/usr/bin/env sh
# Installed by scripts/install-hooks.mjs
node scripts/pre-push-check.mjs
`;

function main() {
  if (!fs.existsSync(HOOKS_DIR)) {
    return;
  }

  try {
    fs.writeFileSync(PRE_PUSH_PATH, HOOK_CONTENT, { mode: 0o755 });
    fs.chmodSync(PRE_PUSH_PATH, 0o755);
    console.log("[hooks] Installed .git/hooks/pre-push");
  } catch (err) {
    console.warn(
      "[hooks] Could not install git pre-push hook:",
      err instanceof Error ? err.message : err
    );
  }
}

main();

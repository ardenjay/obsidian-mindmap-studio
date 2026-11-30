import esbuild from "esbuild";
import builtins from "builtin-modules";
import { execSync } from "node:child_process";

// Commit shown in the settings tab (show-version): short hash, "-dirty" with uncommitted changes, else "unknown"
function buildCommit() {
  try {
    const hash = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    const dirty = execSync("git status --porcelain --untracked-files=no", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    return hash + (dirty ? "-dirty" : "");
  } catch { return "unknown"; }
}

// Obsidian 外掛慣例：打包成單一 CommonJS 的 main.js；obsidian 與 electron／codemirror 由宿主提供
const prod = process.argv[2] === "production";

const ctx = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian", "electron", "@codemirror/*", "@lezer/*", ...builtins],
  format: "cjs",
  target: "es2022",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  outfile: "main.js",
  define: { __BUILD_COMMIT__: JSON.stringify(buildCommit()) },
});

if (prod) { await ctx.rebuild(); process.exit(0); }
await ctx.watch();

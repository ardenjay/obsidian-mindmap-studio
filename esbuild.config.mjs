import esbuild from "esbuild";
import builtins from "builtin-modules";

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
});

if (prod) { await ctx.rebuild(); process.exit(0); }
await ctx.watch();

import { build } from "esbuild";
import { mkdirSync } from "node:fs";

const handlers = ["generate-plan", "list-plans"];

for (const name of handlers) {
  const outdir = `dist/${name}`;
  mkdirSync(outdir, { recursive: true });
  await build({
    entryPoints: [`lambda/${name}.ts`],
    bundle: true,
    platform: "node",
    target: "node20",
    format: "cjs",
    outfile: `${outdir}/index.js`,
    sourcemap: false,
    minify: false,
  });
}

console.log("Built backend Lambda bundles:", handlers.join(", "));

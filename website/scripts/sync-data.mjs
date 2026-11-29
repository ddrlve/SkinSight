// Salin data dan file runtime ke public/ sebelum dev atau build.
// Sumber tunggal teks dan kamus ada di ../app, jadi tidak ada duplikat di git.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");

function copy(from, to) {
  const source = join(web, from);
  if (!existsSync(source)) throw new Error(`File tidak ditemukan: ${source}`);
  mkdirSync(dirname(join(web, to)), { recursive: true });
  cpSync(source, join(web, to), { recursive: true });
}

copy("../app/knowledge_base.json", "public/data/knowledge_base.json");
copy("../app/inci.json", "public/data/inci.json");
for (const file of ["ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"]) {
  copy(`node_modules/onnxruntime-web/dist/${file}`, `public/ort/${file}`);
}
copy("node_modules/@mediapipe/tasks-vision/wasm", "public/mediapipe");
console.log("data dan runtime tersalin ke public/");

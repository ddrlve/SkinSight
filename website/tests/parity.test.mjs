// Membuktikan website menghasilkan angka yang sama dengan app Python.
// Siapkan data dulu: python website/scripts/make_fixtures.py (dari root repo)
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import * as ort from "onnxruntime-web";
import { gradCam } from "../src/lib/gradcam.ts";
import { lanczosResize, sharpness, skinShare, toModelInput } from "../src/lib/image.ts";
import { checkIngredients, fitOf } from "../src/lib/ingredients.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url));
const json = (path) => JSON.parse(read(path).toString("utf8"));
const skip = !existsSync(new URL("fixtures/images.json", import.meta.url)) && "fixtures belum dibuat";

test("prediksi dan Grad-CAM sama dengan Python", { skip }, async () => {
  const meta = json("../public/model/skinsight-e1.json");
  const session = await ort.InferenceSession.create(read("../public/model/skinsight-e1.onnx"));
  let agree = 0;
  let worst = 0;
  let worstCam = 0;
  const cases = json("fixtures/images.json");
  for (const item of cases) {
    const area = { data: new Uint8ClampedArray(read(`fixtures/${item.id}.rgb`)), width: item.side, height: item.side };
    const image = lanczosResize(area, meta.cropSize);
    const input = toModelInput(image, meta.inputSize);
    const output = await session.run({ image: new ort.Tensor("float32", input, [1, meta.inputSize, meta.inputSize, 3]) });
    const probs = Array.from(output.probs.data);
    const cam = gradCam(output.conv.data, meta.convShape, probs, meta.headWeights, meta.cropSize);
    const expected = new Float32Array(new Uint8Array(read(`fixtures/${item.id}.cam`)).buffer);
    agree += Number(probs.indexOf(Math.max(...probs)) === item.probs.indexOf(Math.max(...item.probs)));
    worst = Math.max(worst, ...probs.map((p, i) => Math.abs(p - item.probs[i])));
    worstCam = Math.max(worstCam, cam.reduce((sum, v, i) => sum + Math.abs(v - expected[i]), 0) / cam.length);
    assert.ok(Math.abs(skinShare(image) - item.skin) < 0.02, `skin ${item.id}`);
    assert.ok(Math.abs(sharpness(image) - item.sharpness) <= 0.05 * item.sharpness + 1, `blur ${item.id}`);
  }
  console.log(`gambar ${cases.length} | kelas sama ${agree} | selisih skor maks ${worst.toFixed(4)} | selisih heatmap rata-rata maks ${worstCam.toFixed(4)}`);
  assert.equal(agree, cases.length);
  assert.ok(worst < 0.03);
});

test("cek ingredients sama dengan Python", { skip }, () => {
  const table = json("../public/data/knowledge_base.json").ingredients;
  const inci = json("../public/data/inci.json");
  for (const item of json("fixtures/ingredients.json")) {
    const report = checkIngredients(item.text, table, inci);
    assert.deepEqual(
      { text: item.text, found: report.found.map((e) => e.name.en), guessed: report.guessed, similar: report.similar, listed: report.listed, unknown: report.unknown, total: report.total },
      item,
    );
  }
});

test("kecocokan hanya dari bahan yang ada", () => {
  const table = json("../../app/knowledge_base.json").ingredients;
  const inci = json("../../app/inci.json");
  const sun = fitOf(checkIngredients("Water, Ethylhexyl Triazone, Niacinamide, Sodium Hyaluronate", table, inci));
  assert.deepEqual(sun.problems.map((p) => [p.key, p.uv]), [["dark_spots", true], ["wrinkles", true]]);
  assert.equal(sun.types.find((t) => t.kind === "dry").status, "good");
  assert.equal(sun.types.find((t) => t.kind === "sensitive").status, "unknown");
  const strong = fitOf(checkIngredients("Retinol, Parfum, Salicylic Acid", table, inci));
  assert.deepEqual(strong.types.filter((t) => t.status === "care").map((t) => t.kind), ["sensitive", "pregnant"]);
  assert.deepEqual(fitOf(checkIngredients("Water", table, inci)).problems, []);
});

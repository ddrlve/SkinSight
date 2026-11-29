// Model dijalankan di Web Worker, supaya tampilan tetap lancar saat model menghitung.
import * as ort from "onnxruntime-web/wasm";
import { gradCam, overlay } from "./gradcam";
import { lanczosResize, toModelInput, type Rgb } from "./image";

export interface ModelMeta {
  model: string;
  classes: string[];
  inputSize: number;
  cropSize: number;
  convShape: [number, number, number];
  headWeights: number[][];
  unsureBelow: number;
}

export interface Prediction {
  probs: number[];
  image: Rgb; // crop 256 x 256 yang dianalisis
  heatmap: Rgb;
  ms: number;
}

export type Request = { type: "load" } | { type: "predict"; id: number; area: Rgb };
export type Reply =
  | { type: "progress"; loaded: number; total: number }
  | { type: "ready"; threads: number }
  | { type: "result"; id: number; result: Prediction }
  | { type: "error"; id?: number; message: string };

const post = (reply: Reply) => self.postMessage(reply);
let loading: Promise<{ session: ort.InferenceSession; meta: ModelMeta }> | null = null;

/** Unduh model sambil melaporkan kemajuan. */
async function download(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`Gagal mengunduh model (${response.status})`);
  const total = Number(response.headers.get("content-length")) || 23_500_000;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    post({ type: "progress", loaded, total: Math.max(total, loaded) });
  }
  const bytes = new Uint8Array(loaded);
  chunks.reduce((offset, chunk) => (bytes.set(chunk, offset), offset + chunk.length), 0);
  return bytes;
}

async function load() {
  ort.env.wasm.wasmPaths = `${self.location.origin}/ort/`;
  const threads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  ort.env.wasm.numThreads = threads;
  const meta: ModelMeta = await (await fetch("/model/skinsight-e1.json")).json();
  const bytes = await download("/model/skinsight-e1.onnx");
  const session = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] });
  // pemanasan, supaya analisis pertama tidak lambat
  const zeros = new Float32Array(meta.inputSize * meta.inputSize * 3);
  await session.run({ image: new ort.Tensor("float32", zeros, [1, meta.inputSize, meta.inputSize, 3]) });
  post({ type: "ready", threads });
  return { session, meta };
}

async function predict(area: Rgb): Promise<Prediction> {
  const { session, meta } = await (loading ??= load());
  const start = performance.now();
  const image = lanczosResize(area, meta.cropSize);
  const input = toModelInput(image, meta.inputSize);
  const output = await session.run({
    image: new ort.Tensor("float32", input, [1, meta.inputSize, meta.inputSize, 3]),
  });
  const probs = Array.from(output.probs.data as Float32Array);
  const cam = gradCam(output.conv.data as Float32Array, meta.convShape, probs, meta.headWeights, meta.cropSize);
  return { probs, image, heatmap: overlay(image, cam), ms: Math.round(performance.now() - start) };
}

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    if (data.type === "load") await (loading ??= load());
    else post({ type: "result", id: data.id, result: await predict(data.area) });
  } catch (error) {
    loading = null; // boleh dicoba lagi
    post({ type: "error", id: data.type === "predict" ? data.id : undefined, message: String(error) });
  }
};

"use client";
// Jembatan antara halaman dan Web Worker, plus status unduhan model.
import { useSyncExternalStore } from "react";
import type { Rgb } from "./image";
import type { Prediction, Reply, Request } from "./worker";

export interface ModelStatus {
  state: "idle" | "loading" | "ready" | "error";
  progress: number; // 0..1
  threads: number;
}

const initial: ModelStatus = { state: "idle", progress: 0, threads: 1 };
let status = initial;
let worker: Worker | null = null;
let nextId = 0;
const listeners = new Set<() => void>();
const waiting = new Map<number, { resolve: (p: Prediction) => void; reject: (e: Error) => void }>();

function update(change: Partial<ModelStatus>) {
  status = { ...status, ...change };
  listeners.forEach((listener) => listener());
}

function handle({ data }: MessageEvent<Reply>) {
  if (data.type === "progress") update({ state: "loading", progress: data.loaded / data.total });
  if (data.type === "ready") update({ state: "ready", progress: 1, threads: data.threads });
  if (data.type === "result") {
    waiting.get(data.id)?.resolve(data.result);
    waiting.delete(data.id);
  }
  if (data.type === "error") {
    update({ state: "error" });
    const targets = data.id === undefined ? [...waiting.keys()] : [data.id];
    targets.forEach((id) => waiting.get(id)?.reject(new Error(data.message)));
    targets.forEach((id) => waiting.delete(id));
  }
}

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = handle;
    worker.onerror = () => update({ state: "error" });
  }
  return worker;
}

/** Mulai mengunduh model lebih awal (dipanggil saat user memilih foto). */
export function preloadModel() {
  if (status.state === "idle" || status.state === "error") {
    update({ state: "loading", progress: 0 });
    getWorker().postMessage({ type: "load" } satisfies Request);
  }
}

export function predict(area: Rgb): Promise<Prediction> {
  preloadModel();
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    getWorker().postMessage({ type: "predict", id, area } satisfies Request);
  });
}

export function useModelStatus(): ModelStatus {
  return useSyncExternalStore(
    (listener) => (listeners.add(listener), () => listeners.delete(listener)),
    () => status,
    () => initial,
  );
}

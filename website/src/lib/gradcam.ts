// Grad-CAM tanpa autodiff. Head model adalah Dense softmax di atas global average pooling,
// jadi gradien probabilitas kelas c terhadap fitur kanal k sama untuk semua posisi:
// alpha_k = p_c * (W[k][c] - sum_j p_j W[k][j]) / (tinggi * lebar)
import { bilinear, type Rgb } from "./image.ts";

/** conv: (h * w * k). weights: [k][jumlah kelas]. Hasil: heatmap (size * size) bernilai 0..1. */
export function gradCam(
  conv: Float32Array,
  [h, w, k]: [number, number, number],
  probs: ArrayLike<number>,
  weights: number[][],
  size: number,
): Float32Array {
  const target = Array.from(probs).indexOf(Math.max(...Array.from(probs)));
  const alpha = weights.map((row) => {
    const expected = row.reduce((sum, value, j) => sum + value * probs[j], 0);
    return (probs[target] * (row[target] - expected)) / (h * w);
  });
  const cam = new Float32Array(h * w);
  for (let i = 0; i < cam.length; i++) {
    let sum = 0;
    for (let c = 0; c < k; c++) sum += conv[i * k + c] * alpha[c];
    cam[i] = Math.max(0, sum);
  }
  const peak = Math.max(...cam) + 1e-8;
  return bilinear(cam.map((v) => v / peak), w, h, 1, size);
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Tempel heatmap berwarna (colormap jet) di atas gambar. */
export function overlay(image: Rgb, cam: Float32Array, alpha = 0.4): Rgb {
  const data = new Uint8ClampedArray(image.data.length);
  for (let i = 0; i < cam.length; i++) {
    const v = Math.trunc(255 * cam[i]) / 255;
    const jet = [1.5 - Math.abs(4 * v - 3), 1.5 - Math.abs(4 * v - 2), 1.5 - Math.abs(4 * v - 1)];
    for (let c = 0; c < 3; c++) {
      data[i * 3 + c] = Math.trunc((1 - alpha) * image.data[i * 3 + c] + alpha * 255 * clamp(jet[c]));
    }
  }
  return { data, width: image.width, height: image.height };
}

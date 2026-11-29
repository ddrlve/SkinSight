// Preprocessing di browser, meniru Python persis:
// 1. PIL resize LANCZOS ke 256 x 256 (seperti crop di 02_data)
// 2. tf.image.resize bilinear ke ukuran input model, lalu dipotong ke uint8 (seperti 03_train)

/** Gambar RGB: data berisi width * height * 3 byte. */
export interface Rgb {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export function fromImageData(image: ImageData): Rgb {
  const data = new Uint8ClampedArray(image.width * image.height * 3);
  for (let i = 0, j = 0; i < image.data.length; i += 4, j += 3) {
    data[j] = image.data[i];
    data[j + 1] = image.data[i + 1];
    data[j + 2] = image.data[i + 2];
  }
  return { data, width: image.width, height: image.height };
}

export function toRgba(image: Rgb): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(image.width * image.height * 4);
  for (let i = 0, j = 0; j < image.data.length; i += 4, j += 3) {
    out[i] = image.data[j];
    out[i + 1] = image.data[j + 1];
    out[i + 2] = image.data[j + 2];
    out[i + 3] = 255;
  }
  return out;
}

const sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
const lanczos = (x: number) => (x > -3 && x < 3 ? sinc(x) * sinc(x / 3) : 0);

/** Bobot filter per piksel keluaran, sama dengan algoritma resample PIL. */
function coefficients(from: number, to: number) {
  const scale = from / to;
  const filterScale = Math.max(scale, 1);
  const support = 3 * filterScale;
  return Array.from({ length: to }, (_, out) => {
    const center = (out + 0.5) * scale;
    const start = Math.max(0, Math.floor(center - support + 0.5));
    const end = Math.min(from, Math.floor(center + support + 0.5));
    const weights = Array.from({ length: end - start }, (_, i) => lanczos((i + start - center + 0.5) / filterScale));
    const total = weights.reduce((a, b) => a + b, 0);
    return { start, weights: weights.map((w) => w / total) };
  });
}

/** Satu arah resample (horizontal lalu vertikal), hasil dibulatkan ke uint8 seperti PIL. */
function resampleAxis(image: Rgb, size: number, horizontal: boolean): Rgb {
  const width = horizontal ? size : image.width;
  const height = horizontal ? image.height : size;
  const data = new Uint8ClampedArray(width * height * 3);
  const table = coefficients(horizontal ? image.width : image.height, size);
  const lines = horizontal ? height : width;
  for (let line = 0; line < lines; line++) {
    for (let pos = 0; pos < size; pos++) {
      const { start, weights } = table[pos];
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let k = 0; k < weights.length; k++) {
          const x = horizontal ? start + k : line;
          const y = horizontal ? line : start + k;
          sum += image.data[(y * image.width + x) * 3 + c] * weights[k];
        }
        const x = horizontal ? pos : line;
        const y = horizontal ? line : pos;
        data[(y * width + x) * 3 + c] = Math.round(sum);
      }
    }
  }
  return { data, width, height };
}

export function lanczosResize(image: Rgb, size: number): Rgb {
  return resampleAxis(resampleAxis(image, size, true), size, false);
}

/** Bilinear dengan titik tengah piksel (default tf.image.resize). source: (h, w, channels). */
export function bilinear(source: ArrayLike<number>, w: number, h: number, channels: number, size: number): Float32Array {
  const out = new Float32Array(size * size * channels);
  const sx = w / size;
  const sy = h / size;
  for (let y = 0; y < size; y++) {
    const fy = Math.max(0, (y + 0.5) * sy - 0.5);
    const y0 = Math.floor(fy);
    const y1 = Math.min(h - 1, y0 + 1);
    for (let x = 0; x < size; x++) {
      const fx = Math.max(0, (x + 0.5) * sx - 0.5);
      const x0 = Math.floor(fx);
      const x1 = Math.min(w - 1, x0 + 1);
      for (let c = 0; c < channels; c++) {
        const top = source[(y0 * w + x0) * channels + c] * (1 - (fx - x0)) + source[(y0 * w + x1) * channels + c] * (fx - x0);
        const bottom = source[(y1 * w + x0) * channels + c] * (1 - (fx - x0)) + source[(y1 * w + x1) * channels + c] * (fx - x0);
        out[(y * size + x) * channels + c] = top * (1 - (fy - y0)) + bottom * (fy - y0);
      }
    }
  }
  return out;
}

/** Input model: (1, size, size, 3) float32 bernilai bilangan bulat 0..255. */
export function toModelInput(crop: Rgb, size: number): Float32Array {
  return bilinear(crop.data, crop.width, crop.height, 3, size).map(Math.trunc);
}

// ---------------- pemeriksaan foto (sama dengan app Streamlit) ----------------
const gray = (d: Uint8ClampedArray, i: number) => Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);

/** Variance of Laplacian. Nilai kecil berarti foto buram. */
export function sharpness({ data, width, height }: Rgb): number {
  const g = new Float32Array(width * height);
  for (let i = 0; i < g.length; i++) g[i] = gray(data, i * 3);
  const at = (x: number, y: number) => {
    const mx = x < 0 ? 1 : x >= width ? width - 2 : x;
    const my = y < 0 ? 1 : y >= height ? height - 2 : y;
    return g[my * width + mx];
  };
  let sum = 0;
  let squares = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1) - 4 * at(x, y);
      sum += v;
      squares += v * v;
    }
  }
  return squares / g.length - (sum / g.length) ** 2;
}

/** Porsi piksel yang warnanya mirip kulit (ruang warna YCrCb). Perkiraan kasar. */
export function skinShare({ data, width, height }: Rgb): number {
  let skin = 0;
  for (let i = 0; i < data.length; i += 3) {
    const y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const cr = Math.round((data[i] - y) * 0.713 + 128);
    const cb = Math.round((data[i + 2] - y) * 0.564 + 128);
    if (cr >= 133 && cr <= 180 && cb >= 77 && cb <= 135) skin++;
  }
  return skin / (width * height);
}

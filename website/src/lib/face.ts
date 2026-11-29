// Detektor wajah kecil (MediaPipe BlazeFace), hanya untuk memperingatkan kalau area berisi wajah utuh.
import type { FaceDetector } from "@mediapipe/tasks-vision";

const FACE_SHARE = 0.5; // wajah selebar ini dari area = foto wajah utuh
let detector: Promise<FaceDetector> | null = null;

/** MediaPipe menulis log informasi ("INFO: Created TensorFlow Lite XNNPACK delegate") lewat console.error.
 *  Itu bukan error, jadi log berawalan "INFO:" disaring hanya selama MediaPipe bekerja. */
async function quiet<T>(work: () => Promise<T> | T): Promise<T> {
  const original = console.error;
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].startsWith("INFO:")) return;
    original(...args);
  };
  try {
    return await work();
  } finally {
    console.error = original;
  }
}

async function create(): Promise<FaceDetector> {
  const { FaceDetector, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks("/mediapipe");
  return FaceDetector.createFromOptions(files, {
    baseOptions: { modelAssetPath: "/model/blaze_face_short_range.tflite", delegate: "CPU" },
    runningMode: "IMAGE",
  });
}

/** True kalau area berisi satu wajah penuh. Kalau detektor gagal dimuat, anggap tidak. */
export async function isWholeFace(canvas: HTMLCanvasElement): Promise<boolean> {
  try {
    const faces = await quiet(async () => (await (detector ??= create())).detect(canvas).detections);
    return faces.some((face) => (face.boundingBox?.width ?? 0) >= FACE_SHARE * canvas.width);
  } catch {
    detector = null;
    return false;
  }
}

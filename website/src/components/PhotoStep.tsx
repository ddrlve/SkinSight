"use client";
import { useState, type DragEvent } from "react";
import { KB, useI18n } from "@/lib/i18n";
import { Camera } from "./Camera";

const MAX_SIDE = 2560; // foto besar diperkecil supaya ringan di HP

/** Baca file menjadi canvas dengan orientasi EXIF yang benar. */
async function readPhoto(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image", colorSpaceConversion: "none" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

export function PhotoStep({ onPhoto }: { onPhoto: (canvas: HTMLCanvasElement) => void }) {
  const { lang, w, u } = useI18n();
  const [over, setOver] = useState(false);
  const [failed, setFailed] = useState(false);
  const [camera, setCamera] = useState(false);

  async function open(file?: File | null) {
    if (!file) return;
    setFailed(false);
    try {
      onPhoto(await readPhoto(file));
    } catch {
      setFailed(true);
    }
  }

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    open(event.dataTransfer.files[0]);
  };

  return (
    <div className="step">
      <h2>{w("photo_title")}</h2>
      <p className="muted">{u("photo_tips")}</p>
      {camera ? (
        <Camera onShot={(file) => { setCamera(false); open(file); }} onClose={() => setCamera(false)} />
      ) : (
      <div
        className="dropzone"
        data-over={over}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <p className="drop-hint">{w("photo_drop")}</p>
        <div className="actions center">
          <label className="button primary">
            {w("photo_pick")}
            <input type="file" className="visually-hidden" accept="image/jpeg,image/png,image/webp"
              onChange={(event) => { open(event.target.files?.[0]); event.target.value = ""; }} />
          </label>
          <button type="button" className="button" onClick={() => setCamera(true)}>{w("photo_camera")}</button>
        </div>
      </div>
      )}
      {failed && <p className="notice danger" role="alert">{u("bad_file")}</p>}
      <details className="example">
        <summary>{w("example_title")}</summary>
        <div className="phone-verdict" data-problem="acne">
          <p>{w("example_label")}</p>
          <strong>{KB.problems.acne.name[lang]}, 91%</strong>
        </div>
        <p className="muted">{w("example_more")}</p>
      </details>
    </div>
  );
}

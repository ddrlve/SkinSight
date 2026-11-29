"use client";
import { useState, type DragEvent } from "react";
import { useI18n } from "@/lib/i18n";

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
  const { w, u } = useI18n();
  const [over, setOver] = useState(false);
  const [failed, setFailed] = useState(false);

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

  const input = (label: string, className: string, capture?: "user") => (
    <label className={`button ${className}`}>
      {label}
      <input
        type="file"
        className="visually-hidden"
        accept="image/jpeg,image/png,image/webp"
        capture={capture}
        onChange={(event) => {
          open(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </label>
  );

  return (
    <div className="step">
      <h2>{w("photo_title")}</h2>
      <p className="muted">{u("photo_tips")}</p>
      <div
        className="dropzone"
        data-over={over}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <p className="drop-hint">{w("photo_drop")}</p>
        <div className="actions">
          {input(w("photo_pick"), "primary")}
          {input(w("photo_camera"), "", "user")}
        </div>
      </div>
      {failed && <p className="notice danger" role="alert">{u("bad_file")}</p>}
    </div>
  );
}

"use client";
// Kotak pilih area ("lensa"). Koordinat disimpan dalam piksel foto asli.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { isWholeFace } from "@/lib/face";
import { useI18n } from "@/lib/i18n";
import { fromImageData, lanczosResize, sharpness, skinShare, toRgba, type Rgb } from "@/lib/image";

const CHECK = { crop: 256, rejectBelow: 96, warnBelow: 160, blur: 15, minSkin: 0.2 }; // sama dengan app Streamlit

interface Box { x: number; y: number; size: number }

export function CropStep({ photo, onBack, onArea }: { photo: HTMLCanvasElement; onBack: () => void; onArea: (area: Rgb) => void }) {
  const { w, u } = useI18n();
  const short = Math.min(photo.width, photo.height);
  const smallest = Math.min(short, 48);
  const [box, setBox] = useState<Box>(() => {
    const size = Math.round(short * 0.6);
    return { x: Math.round((photo.width - size) / 2), y: Math.round((photo.height - size) / 2), size };
  });
  const [warnings, setWarnings] = useState<string[] | null>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ mode: "move" | "resize"; px: number; py: number; box: Box } | null>(null);
  const tooSmall = box.size < CHECK.rejectBelow;

  const fit = ({ x, y, size }: Box): Box => {
    const s = Math.round(Math.min(short, Math.max(smallest, size)));
    return { size: s, x: Math.round(Math.min(photo.width - s, Math.max(0, x))), y: Math.round(Math.min(photo.height - s, Math.max(0, y))) };
  };

  useEffect(() => {
    view.current!.getContext("2d")!.drawImage(photo, 0, 0);
  }, [photo]);

  // pratinjau langsung (cepat, memakai canvas)
  useEffect(() => {
    const context = preview.current!.getContext("2d")!;
    context.drawImage(photo, box.x, box.y, box.size, box.size, 0, 0, CHECK.crop, CHECK.crop);
  }, [photo, box]);

  const readArea = () => fromImageData(photo.getContext("2d")!.getImageData(box.x, box.y, box.size, box.size));

  // pemeriksaan foto dijalankan setelah kotak berhenti digerakkan
  useEffect(() => {
    setWarnings(null);
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (tooSmall) return;
      const crop = lanczosResize(readArea(), CHECK.crop);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = CHECK.crop;
      canvas.getContext("2d")!.putImageData(new ImageData(toRgba(crop), CHECK.crop, CHECK.crop), 0, 0);
      const found: string[] = [];
      if (box.size < CHECK.warnBelow) found.push("low_res");
      if (await isWholeFace(canvas)) found.push("whole_face");
      if (sharpness(crop) < CHECK.blur) found.push("blurry");
      if (skinShare(crop) < CHECK.minSkin) found.push("not_skin");
      if (!cancelled) setWarnings(found);
    }, 350);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [photo, box]); // eslint-disable-line react-hooks/exhaustive-deps

  function start(event: PointerEvent, mode: "move" | "resize") {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { mode, px: event.clientX, py: event.clientY, box };
  }

  function move(event: PointerEvent) {
    if (!drag.current) return;
    const { mode, px, py, box: from } = drag.current;
    const scale = photo.width / view.current!.clientWidth; // piksel layar ke piksel foto
    const dx = (event.clientX - px) * scale;
    const dy = (event.clientY - py) * scale;
    if (mode === "move") setBox(fit({ ...from, x: from.x + dx, y: from.y + dy }));
    else {
      const limit = Math.min(photo.width - from.x, photo.height - from.y);
      setBox(fit({ ...from, size: Math.min(limit, from.size + Math.max(dx, dy)) }));
    }
  }

  const resize = (size: number) => setBox((b) => fit({ size, x: b.x + (b.size - size) / 2, y: b.y + (b.size - size) / 2 }));

  function keys(event: KeyboardEvent) {
    const step = Math.max(1, Math.round(box.size / 20));
    const moves: Record<string, Partial<Box>> = { ArrowLeft: { x: box.x - step }, ArrowRight: { x: box.x + step }, ArrowUp: { y: box.y - step }, ArrowDown: { y: box.y + step } };
    if (moves[event.key]) setBox(fit({ ...box, ...moves[event.key] }));
    else if (event.key === "+" || event.key === "=") resize(box.size + step);
    else if (event.key === "-") resize(box.size - step);
    else return;
    event.preventDefault();
  }

  const percent = (value: number, total: number) => `${(100 * value) / total}%`;

  return (
    <div className="step">
      <h2>{w("area_title")}</h2>
      <p className="muted">{u("crop_help")}</p>
      <div className="crop-layout">
        <div className="crop-frame" data-lenis-prevent>
          <div className="crop-photo">
            <canvas ref={view} width={photo.width} height={photo.height} />
            <div
              className="lens"
              tabIndex={0}
              role="application"
              aria-label={w("area_keys")}
              style={{ left: percent(box.x, photo.width), top: percent(box.y, photo.height), width: percent(box.size, photo.width), height: percent(box.size, photo.height) }}
              onPointerDown={(event) => start(event, "move")}
              onPointerMove={move}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={keys}
            >
              <span className="handle" onPointerDown={(event) => start(event, "resize")} onPointerMove={move} onPointerUp={() => (drag.current = null)} />
            </div>
          </div>
        </div>
        <aside className="crop-side">
          <figure>
            <canvas ref={preview} width={CHECK.crop} height={CHECK.crop} />
            <figcaption>{u("preview")}</figcaption>
          </figure>
          <label className="slider">
            <span>{w("area_size")}</span>
            <input type="range" min={smallest} max={short} value={box.size} onChange={(event) => resize(Number(event.target.value))} />
          </label>
          <div className="checks" role="status">
            {tooSmall && <p className="notice danger">{u("too_small", { px: box.size, min: CHECK.rejectBelow })}</p>}
            {!tooSmall && warnings === null && <p className="muted">{w("checking")}</p>}
            {!tooSmall && warnings?.length === 0 && <p className="notice good">{w("area_ok")}</p>}
            {!tooSmall && warnings?.map((key) => <p key={key} className="notice">{u(key, { px: box.size })}</p>)}
          </div>
        </aside>
      </div>
      <p className="muted keys-hint">{w("area_keys")}</p>
      <div className="actions sticky">
        <button type="button" className="button" onClick={onBack}>{w("change_photo")}</button>
        <button type="button" className="button primary" disabled={tooSmall} onClick={() => onArea(readArea())}>{w("next")}</button>
      </div>
    </div>
  );
}

"use client";
// Kamera di dalam halaman (HP dan laptop). Gambar hanya ada di memori perangkat.
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";

export function Camera({ onShot, onClose }: { onShot: (file: File) => void; onClose: () => void }) {
  const { w } = useI18n();
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [state, setState] = useState<"starting" | "ready" | "denied">("starting");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    setState("starting");
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } } });
        if (cancelled) return stream.getTracks().forEach((track) => track.stop());
        video.current!.srcObject = stream;
        await video.current!.play();
        setState("ready");
      } catch {
        if (!cancelled) setState("denied");
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop()); // kamera selalu dimatikan saat ditutup
    };
  }, [facing]);

  function shoot() {
    const source = video.current!;
    const canvas = document.createElement("canvas");
    canvas.width = source.videoWidth;
    canvas.height = source.videoHeight;
    canvas.getContext("2d")!.drawImage(source, 0, 0);
    canvas.toBlob((blob) => blob && onShot(new File([blob], "camera.jpg", { type: "image/jpeg" })), "image/jpeg", 0.95);
  }

  return (
    <div className="camera">
      {state === "denied" ? (
        <p className="notice danger" role="alert">{w("camera_denied")}</p>
      ) : (
        <video ref={video} playsInline muted data-mirror={facing === "user"} />
      )}
      <div className="actions center">
        <button type="button" className="button" onClick={onClose}>{w("camera_close")}</button>
        {state !== "denied" && (
          <>
            <button type="button" className="button primary" disabled={state !== "ready"} onClick={shoot}>{w("camera_shot")}</button>
            <button type="button" className="button" onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}>{w("camera_flip")}</button>
          </>
        )}
      </div>
    </div>
  );
}

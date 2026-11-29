"use client";
// Alur utama: 1 Foto, 2 Area, 3 Tipe kulit, lalu Hasil. Satu langkah terlihat dalam satu waktu.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { predict, preloadModel, useModelStatus } from "@/lib/model";
import { scrollToElement } from "@/lib/motion";
import type { Rgb } from "@/lib/image";
import type { Prediction } from "@/lib/worker";
import { CropStep } from "./CropStep";
import { PhotoStep } from "./PhotoStep";
import { Results } from "./Results";
import { SkinTypeStep, type SkinType } from "./SkinTypeStep";

type Step = 0 | 1 | 2 | 3;

export function Analyzer() {
  const { w, u } = useI18n();
  const model = useModelStatus();
  const [step, setStep] = useState<Step>(0);
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [area, setArea] = useState<Rgb | null>(null);
  const [skin, setSkin] = useState<SkinType | null>(null);
  const [result, setResult] = useState<Prediction | null>(null);
  const [history, setHistory] = useState<Prediction[]>([]);
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLElement>(null);
  const moved = useRef(false);

  // pindah langkah: gulir ke awal kartu (tidak saat halaman pertama dibuka)
  useEffect(() => {
    if (moved.current) scrollToElement(top.current);
  }, [step]);
  const go = (next: Step) => {
    moved.current = true;
    setStep(next);
  };

  async function analyze() {
    if (!area || !skin) return;
    setBusy(true);
    try {
      const prediction = await predict(area);
      setResult(prediction);
      setHistory((items) => [...items, prediction]);
      go(3);
    } catch {
      // status "error" sudah ditampilkan di bawah
    } finally {
      setBusy(false);
    }
  }

  const steps = [w("step_photo"), w("step_area"), w("step_type"), w("step_result")];
  const percent = Math.round(model.progress * 100);

  return (
    <section className="tool glass-card" id="cek" ref={top}>
      <ol className="stepper">
        {steps.map((label, index) => (
          <li key={label} data-state={index === step ? "now" : index < step ? "done" : "next"}>
            <button type="button" disabled={index >= step} onClick={() => go(index as Step)} aria-current={index === step ? "step" : undefined}>
              <span className="dot" aria-hidden="true">
                {index === step && <motion.span layoutId="step-dot" className="dot-fill" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
                <span>{index + 1}</span>
              </span>
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
      <motion.div
        className="stage"
        key={step}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {step === 0 && (
          <PhotoStep
            onPhoto={(canvas) => {
              setPhoto(canvas);
              setResult(null);
              preloadModel(); // model diunduh sambil user memilih area
              go(1);
            }}
          />
        )}
        {step === 1 && photo && (
          <CropStep photo={photo} onBack={() => go(0)} onArea={(next) => { setArea(next); go(2); }} />
        )}
        {step === 2 && (
          <SkinTypeStep value={skin} onChange={setSkin} onBack={() => go(1)}>
            <button type="button" className="button primary" disabled={!skin || busy} onClick={analyze}>
              {busy ? u("analyzing") : u("analyze")}
            </button>
          </SkinTypeStep>
        )}
        {step === 3 && result && skin && (
          <Results result={result} skin={skin} history={history} onPick={setResult} onAgain={() => go(1)} onNewPhoto={() => go(0)} />
        )}
      </motion.div>
      </AnimatePresence>

      {step > 0 && step < 3 && (
        <div className="model-status" role="status">
          {model.state === "loading" && (
            <>
              <span>{w("model_loading", { pct: percent })}</span>
              <span className="bar"><span style={{ transform: `scaleX(${model.progress})` }} /></span>
            </>
          )}
          {model.state === "ready" && <span className="ready">{w("model_ready")}</span>}
          {model.state === "error" && (
            <>
              <span className="notice danger">{w("model_error")}</span>
              <button type="button" className="button" onClick={preloadModel}>{w("retry")}</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

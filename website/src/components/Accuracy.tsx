"use client";
// Info akurasi dibuat ringkas: satu baris, rincian hanya kalau dibuka.
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";

export function Accuracy() {
  const { w } = useI18n();
  const [open, setOpen] = useState(false);
  const facts = [
    { value: "91%", label: w("acc_close") },
    { value: "0.87", label: w("acc_f1") },
    { value: "70%", label: w("acc_dark") },
  ];
  return (
    <div className="accuracy">
      <button type="button" className="text-button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {w("acc_title")} <span className="muted">{w("acc_short")}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="accuracy-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <dl>
              {facts.map((fact) => (
                <div key={fact.value}>
                  <dd>{fact.value}</dd>
                  <dt>{fact.label}</dt>
                </div>
              ))}
            </dl>
            <p className="muted">{w("acc_face")}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

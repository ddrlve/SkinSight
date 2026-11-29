"use client";
// Beranda: apa SkinSight itu, cara kerjanya, dan privasi. Alat ceknya ada di /analyze.
import { motion } from "motion/react";
import Link from "next/link";
import { useRef } from "react";
import { Accuracy } from "@/components/Accuracy";
import { CLASSES, KB, useI18n } from "@/lib/i18n";
import { useReveal } from "@/lib/motion";

const hoverLift = { y: -6, transition: { type: "spring" as const, stiffness: 300, damping: 22 } };

export default function Home() {
  const { lang, w, u } = useI18n();
  const page = useRef<HTMLDivElement>(null);
  useReveal(page);
  const steps = [w("how_1"), w("how_2"), w("how_3"), w("how_4")];
  const features = [
    { key: "heat", title: w("f_heat_t"), body: w("f_heat_b") },
    { key: "care", title: w("f_care_t"), body: w("f_care_b") },
    { key: "ing", title: w("f_ing_t"), body: w("f_ing_b") },
  ];

  return (
    <div ref={page} className="home">
      <section className="hero">
        <div className="hero-copy">
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            {w("hero_a")} <em>{w("hero_b")}</em>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}>
            {w("hero_body")}
          </motion.p>
          <motion.div className="actions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}>
            <Link className="button primary" href="/analyze">{w("hero_start")}</Link>
            <Link className="button glass" href="/ingredients">{w("hero_second")}</Link>
          </motion.div>
          <p className="hero-note">{w("hero_free")}</p>
        </div>

        {/* maskot di tengah, empat masalah yang dikenali mengorbit pelan */}
        <motion.div className="orbit" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}>
          <img className="orbit-mascot" src="/mochi.svg" alt="Mochi" width={290} height={250} />
          <div className="orbit-ring" aria-hidden="true">
            {CLASSES.map((key, i) => (
              <span key={key} className="orbit-item" style={{ "--i": i } as React.CSSProperties}>
                <span className="chip" data-problem={key}>
                  <span className="chip-dot" />
                  {KB.problems[key].name[lang]}
                </span>
              </span>
            ))}
          </div>
        </motion.div>
      </section>

      <section className="section how" aria-labelledby="how">
        <h2 id="how" data-reveal>{w("how_title")}</h2>
        <ol className="how-list">
          {steps.map((text, i) => (
            <motion.li key={i} data-reveal whileHover={hoverLift}>
              <span className="how-number" aria-hidden="true">{i + 1}</span>
              <p>{text}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      <section className="section" aria-labelledby="detect">
        <h2 id="detect" data-reveal>{w("detect_title")}</h2>
        <ul className="detect">
          {CLASSES.map((key) => (
            <motion.li key={key} data-problem={key} data-reveal whileHover={hoverLift}>
              <h3>{KB.problems[key].name[lang]}</h3>
              <p>{KB.problems[key].about[lang]}</p>
              <p className="muted">{KB.problems[key].signs[lang][0]}</p>
            </motion.li>
          ))}
        </ul>
        <p className="muted" data-reveal>{u("detect_not")}</p>
      </section>

      <section className="section" aria-labelledby="features">
        <h2 id="features" data-reveal>{w("feature_title")}</h2>
        <ul className="features">
          {features.map((f) => (
            <motion.li key={f.key} data-feature={f.key} data-reveal whileHover={hoverLift}>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </motion.li>
          ))}
        </ul>
      </section>

      <section className="section privacy" aria-labelledby="privacy">
        <div className="privacy-card glass" data-reveal>
          <img src="/mochi-icon.svg" alt="" width={56} height={64} />
          <div>
            <h2 id="privacy">{w("privacy_title")}</h2>
            <p>{w("privacy_body")}</p>
            <ul className="pills">
              {[w("privacy_1"), w("privacy_2"), w("privacy_3")].map((text) => <li key={text}>{text}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="section cta" data-reveal>
        <h2>{w("cta_title")}</h2>
        <Link className="button primary" href="/analyze">{w("hero_start")}</Link>
        <Accuracy />
      </section>
    </div>
  );
}

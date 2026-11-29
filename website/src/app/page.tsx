"use client";
// Beranda: apa SkinSight itu, cara kerjanya, empat masalah, cara membaca hasil, tips foto, privasi, dan FAQ.
// Alat ceknya ada di /analyze. Susunan mengikuti design/: terpusat (Letters), hero langit dengan HP (Bevel),
// kartu menumpuk dan pita gambar (BeautyStudio).
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { SkinSwatch, type SwatchKey } from "@/components/SkinSwatch";
import { TipArt, type TipKind } from "@/components/TipArt";
import { CLASSES, KB, useI18n, type Key } from "@/lib/i18n";
import { FlashHeading, Roll, useStack } from "@/lib/motion";

const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: "spring" as const, stiffness: 260, damping: 30 };
const SCORES: [SwatchKey, number][] = [["acne", 0.82], ["dark_spots", 0.11], ["blackheads_pores", 0.05], ["wrinkles", 0.02]];

/** Contoh daftar skor, dipakai di HP pada hero dan di langkah 4. */
function ScoreList({ count = 4 }: { count?: number }) {
  const { lang } = useI18n();
  return (
    <ul className="mini-scores">
      {SCORES.slice(0, count).map(([key, value]) => (
        <li key={key} data-problem={key}>
          <span>{KB.problems[key].name[lang]}</span>
          <span>{Math.round(value * 100)}%</span>
          <span className="bar"><span style={{ transform: `scaleX(${value})` }} /></span>
        </li>
      ))}
    </ul>
  );
}

/** Gambar HP berisi contoh layar hasil. */
function Phone() {
  const { lang, w } = useI18n();
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-screen">
        <span className="phone-island" />
        <p className="phone-label">{w("hero_card_label")}</p>
        <p className="phone-title">{KB.problems.acne.name[lang]}</p>
        <div className="heat-demo">
          <SkinSwatch problem="acne" />
          <span className="heat-glow" />
        </div>
        <ScoreList count={3} />
      </div>
    </div>
  );
}

/** Empat panel masalah. Selalu satu yang terbuka, membuka yang lain menutup yang lama. */
function Problems() {
  const { lang, w, u } = useI18n();
  const [open, setOpen] = useState<SwatchKey>("acne");
  return (
    <ul className="panels">
      {(CLASSES as SwatchKey[]).map((key) => {
        const problem = KB.problems[key];
        const active = open === key;
        return (
          <motion.li layout key={key} data-problem={key} className="panel" data-open={active} transition={spring}>
            <motion.button layout="position" type="button" className="panel-head" aria-expanded={active} onClick={() => setOpen(key)}>
              <SkinSwatch problem={key} className="panel-swatch" />
              <span className="panel-name">{problem.name[lang]}</span>
              {!active && <span className="panel-more">{w("more")}</span>}
            </motion.button>
            <AnimatePresence initial={false}>
              {active && (
                <motion.div className="panel-body" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.15 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
                  <p className="panel-about">{problem.about[lang]}</p>
                  <p className="card-label">{u("signs")}</p>
                  <ul className="list">{problem.signs[lang].map((s) => <li key={s}>{s}</li>)}</ul>
                  <p className="card-label">{u("causes")}</p>
                  <ul className="list">{problem.causes[lang].map((c) => <li key={c}>{c}</li>)}</ul>
                  <p className="card-label">{u("see_doctor")}</p>
                  <p>{problem.see_doctor[lang]}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.li>
        );
      })}
    </ul>
  );
}

/** Gambar kecil untuk tiap kartu langkah. */
function StepArt({ step }: { step: number }) {
  const { u } = useI18n();
  if (step === 1) {
    return (
      <div className="art art-upload">
        {(["acne", "dark_spots", "wrinkles"] as const).map((k) => <SkinSwatch key={k} problem={k} />)}
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="art art-lens">
        <SkinSwatch problem="blackheads_pores" />
        <span className="art-box" />
      </div>
    );
  }
  if (step === 3) {
    return (
      <div className="art art-choices">
        {(["a_shiny", "a_normal", "a_dry"] as const).map((k, i) => <span key={k} data-on={i === 0}>{u(k)}</span>)}
      </div>
    );
  }
  return <div className="art art-scores"><ScoreList /></div>;
}

function Faq() {
  const { w } = useI18n();
  const [open, setOpen] = useState<number | null>(0);
  const items = w("faq").split("||").map((pair) => pair.split("|"));
  return (
    <ul className="faq">
      {items.map(([q, a], i) => (
        <li key={q}>
          <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            <span>{q}</span>
            <motion.span className="faq-icon" animate={{ rotate: open === i ? 45 : 0 }} transition={spring} aria-hidden="true">+</motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.28, ease }} className="faq-answer">
                <p>{a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  const { lang, w, u } = useI18n();
  const steps = useRef<HTMLOListElement>(null);
  useStack(steps);
  const read = [1, 2, 3] as const;
  const tips: TipKind[] = ["light", "focus", "frame", "clean"];
  const tipsDo = w("tips_do").split("|");
  const tipsDont = w("tips_dont").split("|");
  const strip = [...CLASSES, ...CLASSES, ...CLASSES] as SwatchKey[];

  return (
    <div className="home">
      <section className="hero">
        <FlashHeading as="h1" text={w("hero_a")} accent={w("hero_b")} />
        <p className="hero-body">{w("hero_body")}</p>
        <div className="actions center">
          <Link className="button primary" href="/analyze"><Roll text={w("hero_start")} /></Link>
          <Link className="button glass" href="/ingredients"><Roll text={w("hero_second")} /></Link>
        </div>
        <p className="hero-note">{w("hero_free")} {w("privacy_2")}.</p>
        <motion.div className="hero-stage" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.25, ease }}>
          <Phone />
          <img className="hero-mascot" src="/mochi.svg" alt="Mochi" width={290} height={250} />
          <div className="hero-chip glass left">
            <strong>{w("privacy_2")}</strong>
            <span>{w("chip_device")}</span>
          </div>
          <div className="hero-chip glass right">
            <strong>82%</strong>
            <span>{w("not_severity")}</span>
          </div>
        </motion.div>
      </section>

      <section className="section" aria-labelledby="how">
        <FlashHeading id="how" text={w("how_title")} />
        <ol className="stack" ref={steps}>
          {[1, 2, 3, 4].map((n) => (
            <li key={n} data-stack style={{ "--i": n - 1 } as React.CSSProperties}>
              <div className={`stack-card tone-${n}`}>
                <div>
                  <span className="stack-number">{n}</span>
                  <h3>{w(`how_${n}t` as Key)}</h3>
                  <p>{w(`how_${n}` as Key)}</p>
                </div>
                <StepArt step={n} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="section" aria-labelledby="detect">
        <FlashHeading id="detect" text={w("detect_title")} />
        <p className="section-lead">{w("problems_body")}</p>
        <Problems />
        <p className="muted center-text">{u("detect_not")}</p>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) =>
            strip.map((key, i) => (
              <figure key={`${copy}-${i}`} data-problem={key}>
                <SkinSwatch problem={key} />
                <figcaption>{KB.problems[key].name[lang]}</figcaption>
              </figure>
            )),
          )}
        </div>
      </div>

      <section className="section" aria-labelledby="read">
        <FlashHeading id="read" text={w("read_title")} />
        <div className="read">
          {read.map((n) => (
            <article key={n} className="read-card">
              <div className="read-visual">
                {n === 1 && <p className="big-number">82%</p>}
                {n === 2 && <div className="heat-demo"><SkinSwatch problem="acne" /><span className="heat-glow" /></div>}
                {n === 3 && <ScoreList />}
              </div>
              <h3>{w(`read_${n}t` as Key)}</h3>
              <p>{w(`read_${n}` as Key)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="tips">
        <FlashHeading id="tips" text={w("tips_title")} />
        <p className="section-lead">{w("tips_lead")}</p>
        <ul className="tips">
          {tips.map((kind, i) => (
            <li key={kind}>
              <h3>{w(`tip_${kind}` as Key)}</h3>
              <div className="tip-pair">
                <figure><TipArt kind={kind} good /><figcaption>{tipsDo[i]}</figcaption></figure>
                <figure><TipArt kind={kind} good={false} /><figcaption>{tipsDont[i]}</figcaption></figure>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="features">
        <FlashHeading id="features" text={w("feature_title")} />
        <ul className="features">
          {(["heat", "care", "ing"] as const).map((key) => (
            <li key={key}>
              <h3>{w(`f_${key}_t` as Key)}</h3>
              <p>{w(`f_${key}_b` as Key)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section privacy" aria-labelledby="privacy">
        <img src="/mochi-icon.svg" alt="" width={72} height={82} />
        <FlashHeading id="privacy" text={w("privacy_title")} />
        <p className="section-lead">{w("privacy_body")}</p>
        <ul className="pills">
          {[w("privacy_1"), w("privacy_2"), w("privacy_3")].map((text) => <li key={text}>{text}</li>)}
        </ul>
      </section>

      <section className="section" aria-labelledby="faq">
        <FlashHeading id="faq" text={w("faq_title")} />
        <Faq />
      </section>

      <section className="section cta">
        <FlashHeading text={w("cta_title")} />
        <Link className="button primary" href="/analyze"><Roll text={w("hero_start")} /></Link>
        <p className="muted">{u("disclaimer")}</p>
      </section>
    </div>
  );
}

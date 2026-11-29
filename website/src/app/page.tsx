"use client";
// Beranda: apa SkinSight itu, cara kerjanya, empat masalah, cara membaca hasil, tips foto,
// cek bahan, privasi, dan FAQ.
// Alat ceknya ada di /analyze. Susunan mengikuti design/: terpusat (Letters), hero langit dengan HP (Bevel),
// kartu menumpuk dan panel bergambar (BeautyStudio).
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { SkinSwatch, type SwatchKey } from "@/components/SkinSwatch";
import { TipArt, type TipKind } from "@/components/TipArt";
import { CLASSES, KB, useI18n, type Key } from "@/lib/i18n";
import { RevealHeading, Roll, useStack } from "@/lib/motion";

const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: "spring" as const, stiffness: 260, damping: 30 };
const SCORES: [SwatchKey, number][] = [["acne", 0.82], ["dark_spots", 0.11], ["blackheads_pores", 0.05], ["wrinkles", 0.02]];

/** Contoh daftar skor, dipakai di HP pada hero dan di langkah 4. */
function ScoreList() {
  const { lang } = useI18n();
  return (
    <ul className="mini-scores">
      {SCORES.map(([key, value]) => (
        <li key={key} data-problem={key}>
          <span>{KB.problems[key].name[lang]}</span>
          <span>{Math.round(value * 100)}%</span>
          <span className="bar"><span style={{ transform: `scaleX(${value})` }} /></span>
        </li>
      ))}
    </ul>
  );
}

/** Ikon sinyal, wifi, dan baterai di status bar HP. */
function StatusIcons() {
  return (
    <svg className="phone-icons" viewBox="0 0 66 12" fill="currentColor">
      {[3, 5.5, 8, 10.5].map((h, i) => <rect key={i} x={i * 4.2} y={12 - h} width="3" height={h} rx="0.8" />)}
      <path d="M26 4.2a9 9 0 0 1 12 0l-1.3 1.4a7 7 0 0 0-9.4 0zm2.6 2.8a5.2 5.2 0 0 1 6.8 0L32 10.6z" />
      <rect x="42.5" y="1" width="20" height="10" rx="3" fill="none" stroke="currentColor" opacity="0.4" />
      <rect x="44.5" y="3" width="14" height="6" rx="1.6" />
      <rect x="63.5" y="4" width="1.6" height="4" rx="0.8" opacity="0.4" />
    </svg>
  );
}

/** Gambar HP berisi tiruan halaman hasil yang asli: status bar, langkah, kartu hasil, heatmap, skor, tab bar. */
function Phone() {
  const { lang, w } = useI18n();
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-screen">
        <div className="phone-status"><span>9:41</span><StatusIcons /></div>
        <span className="phone-island" />
        <div className="phone-app">
          <img src="/mochi-icon.svg" alt="" width={18} height={20} />
          <strong>SkinSight</strong>
          <span>ID</span>
        </div>
        <div className="phone-steps"><i /><i /><i /><i data-now /></div>
        <div className="phone-verdict" data-problem="acne">
          <p>{w("result_title")}</p>
          <strong>{KB.problems.acne.name[lang]}</strong>
        </div>
        <div className="heat-demo">
          <SkinSwatch problem="acne" />
          <span className="heat-glow" />
        </div>
        <ScoreList />
        <div className="phone-tabbar">
          <span>{w("nav_home")}</span>
          <span data-now>{w("nav_photo")}</span>
          <span>{w("nav_ingredients")}</span>
        </div>
      </div>
    </div>
  );
}

/** Empat masalah sebagai daftar ringkas, mirip daftar skor di layar hasil.
 *  Klik satu baris untuk membuka detailnya; baris lain yang terbuka otomatis tertutup. */
function Problems() {
  const { lang, u } = useI18n();
  const [open, setOpen] = useState<SwatchKey | null>(null);
  return (
    <ul className="problem-list">
      {(CLASSES as SwatchKey[]).map((key) => {
        const problem = KB.problems[key];
        const active = open === key;
        return (
          <li key={key} data-problem={key} data-open={active}>
            <button type="button" className="problem-row" aria-expanded={active} onClick={() => setOpen(active ? null : key)}>
              <SkinSwatch problem={key} className="problem-thumb" />
              <span className="problem-name">{problem.name[lang]}</span>
              <span className="problem-hint">{problem.signs[lang][0]}</span>
              <motion.span className="problem-chevron" animate={{ rotate: active ? 90 : 0 }} transition={spring} aria-hidden="true">›</motion.span>
            </button>
            <AnimatePresence initial={false}>
              {active && (
                <motion.div className="problem-detail" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease }}>
                  <div className="problem-detail-inner">
                    <p className="problem-about">{problem.about[lang]}</p>
                    <div className="problem-cols">
                      <div>
                        <h3>{u("signs")}</h3>
                        <ul className="list">{problem.signs[lang].map((s) => <li key={s}>{s}</li>)}</ul>
                      </div>
                      <div>
                        <h3>{u("causes")}</h3>
                        <ul className="list">{problem.causes[lang].map((c) => <li key={c}>{c}</li>)}</ul>
                      </div>
                    </div>
                    <p className="problem-doctor"><strong>{u("see_doctor")}</strong> {problem.see_doctor[lang]}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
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
  const { w, u } = useI18n();
  const steps = useRef<HTMLOListElement>(null);
  useStack(steps);
  const read = [1, 2, 3] as const;
  const tips: TipKind[] = ["light", "focus", "frame", "clean"];
  const tipsDo = w("tips_do").split("|");
  const tipsDont = w("tips_dont").split("|");

  return (
    <div className="home">
      <section className="hero">
        <RevealHeading as="h1" text={w("hero_a")} accent={w("hero_b")} />
        <p className="hero-body">{w("hero_body")}</p>
        <div className="actions center">
          <Link className="button primary" href="/analyze"><Roll text={w("hero_start")} /></Link>
          <Link className="button glass" href="/ingredients"><Roll text={w("hero_second")} /></Link>
        </div>
        <p className="hero-note">{w("hero_free")} {w("privacy_2")}.</p>
        {/* HP utuh di tengah, Mochi di kirinya dan satu label di kanannya: tidak ada yang menutupi isi layar */}
        <motion.div className="hero-stage" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.25, ease }}>
          <img className="hero-mascot" src="/mochi.svg" alt="" width={290} height={250} />
          <Phone />
          <div className="hero-chip glass">
            <strong>{w("privacy_2")}</strong>
            <span>{w("chip_device")}</span>
          </div>
        </motion.div>
      </section>

      <section className="section" aria-labelledby="how">
        <RevealHeading id="how" text={w("how_title")} />
        <ol className="stack" ref={steps}>
          {[1, 2, 3, 4].map((n) => (
            <li key={n} data-stack style={{ "--i": n - 1 } as React.CSSProperties}>
              <div className={`stack-card tone-${n}`}>
                <div>
                  <span className="stack-number">{String(n).padStart(2, "0")}</span>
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
        <RevealHeading id="detect" text={w("detect_title")} />
        <p className="section-lead">{w("problems_body")}</p>
        <Problems />
        <p className="muted center-text">{u("detect_not")}</p>
      </section>

      <section className="section" aria-labelledby="read">
        <RevealHeading id="read" text={w("read_title")} />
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
        <RevealHeading id="tips" text={w("tips_title")} />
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
        <RevealHeading id="features" text={w("feature_title")} />
        <div className="bento">
          <Link href="/ingredients" className="bento-main">
            <h3>{w("f_ing_t")}</h3>
            <p>{w("f_ing_b")}</p>
            <ul className="ing-demo" aria-hidden="true">
              {["Aqua", "Glycerin", "Niacinamide", "Salicylic Acid", "Parfum"].map((name) => <li key={name}>{name}</li>)}
            </ul>
            <span className="button primary"><Roll text={w("hero_second")} /></span>
          </Link>
          {(["heat", "care"] as const).map((key) => (
            <article key={key}>
              <h3>{w(`f_${key}_t` as Key)}</h3>
              <p>{w(`f_${key}_b` as Key)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section privacy" aria-labelledby="privacy">
        <img src="/mochi-icon.svg" alt="" width={72} height={82} />
        <RevealHeading id="privacy" text={w("privacy_title")} />
        <p className="section-lead">{w("privacy_body")}</p>
        <ul className="pills">
          {[w("privacy_1"), w("privacy_2"), w("privacy_3")].map((text) => <li key={text}>{text}</li>)}
        </ul>
      </section>

      <section className="section" aria-labelledby="faq">
        <RevealHeading id="faq" text={w("faq_title")} />
        <Faq />
      </section>

      <section className="section cta">
        <RevealHeading text={w("cta_title")} />
        <Link className="button primary" href="/analyze"><Roll text={w("hero_start")} /></Link>
        <p className="muted">{u("disclaimer")}</p>
      </section>
    </div>
  );
}

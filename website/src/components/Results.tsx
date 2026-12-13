"use client";
import { motion, type Variants } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CLASSES, KB, useI18n } from "@/lib/i18n";
import { toRgba, type Rgb } from "@/lib/image";
import type { Prediction } from "@/lib/worker";
import type { SkinType } from "./SkinTypeStep";

const UNSURE_BELOW = 0.7;

// kartu hasil masuk satu per satu, dan sedikit terangkat saat disentuh kursor
const grid: Variants = { show: { transition: { staggerChildren: 0.08 } } };
const card: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 260, damping: 26 } },
};
const lift = { y: -4, transition: { type: "spring" as const, stiffness: 320, damping: 24 } };
const Card = motion.article;

function Picture({ image, className }: { image: Rgb; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    ref.current!.getContext("2d")!.putImageData(new ImageData(toRgba(image), image.width, image.height), 0, 0);
  }, [image]);
  return <canvas ref={ref} width={image.width} height={image.height} className={className} />;
}

const percent = (p: number) => `${Math.round(p * 100)}%`;
const topOf = (probs: number[]) => probs.indexOf(Math.max(...probs));

interface Props {
  result: Prediction;
  skin: SkinType;
  history: Prediction[];
  onPick: (item: Prediction) => void;
  onAgain: () => void;
  onNewPhoto: () => void;
}

export function Results({ result, skin, history, onPick, onAgain, onNewPhoto }: Props) {
  const { lang, w, u } = useI18n();
  const [heat, setHeat] = useState(100);
  const [tab, setTab] = useState<"signs" | "products" | "care" | "avoid">("products");
  const order = result.probs.map((_, i) => i).sort((a, b) => result.probs[b] - result.probs[a]);
  const key = CLASSES[order[0]];
  const problem = KB.problems[key];
  const nameAt = (rank: number) => `${KB.problems[CLASSES[order[rank]]].name[lang]} (${percent(result.probs[order[rank]])})`;
  // di bawah UNSURE_BELOW, akurasi validation hanya 67% (04_evaluate, Tabel 6), jadi app tidak menyebut satu masalah
  const unsure = result.probs[order[0]] < UNSURE_BELOW;
  const type = KB.skin_types[skin.kind];
  const tabs = { signs: u("signs"), products: u("products"), care: u("habits"), avoid: u("avoid") };
  const sources = [...new Set([...problem.sources, ...KB.skin_type_sources])];

  return (
    <motion.div className="results" aria-live="polite" variants={grid} initial="hidden" animate="show">
      <Card variants={card} whileHover={lift} className="card verdict" data-problem={key}>
        {unsure ? (
          <>
            <h2>{w("unsure_title")}</h2>
            <p className="notice">{w("unsure_guess", { first: nameAt(0), second: nameAt(1) })}</p>
            <p className="muted">{u("always_one")}</p>
          </>
        ) : (
          <>
            <p className="card-label">{w("result_title")}</p>
            <h2>{problem.name[lang]}</h2>
            <p className="confidence"><strong>{percent(result.probs[order[0]])}</strong> {w("not_severity")}</p>
            <p>{problem.about[lang]}</p>
          </>
        )}
        <p className="notice danger">{w("doctor_short")}</p>
      </Card>

      <Card variants={card} whileHover={lift} className="card heat">
        <h3>{u("heatmap")}</h3>
        <div className="heat-stack">
          <Picture image={result.image} />
          <div style={{ opacity: heat / 100 }}><Picture image={result.heatmap} /></div>
        </div>
        <label className="slider">
          <span>{w("heat_slider")}</span>
          <input type="range" min={0} max={100} value={heat} onChange={(event) => setHeat(Number(event.target.value))} />
        </label>
        <p className="muted">{u("heatmap_help")}</p>
      </Card>

      <Card variants={card} whileHover={lift} className="card scores">
        <h3>{u("all_scores")}</h3>
        <ul>
          {order.map((i) => (
            <li key={CLASSES[i]} data-problem={CLASSES[i]}>
              <span>{KB.problems[CLASSES[i]].name[lang]}</span>
              <span>{percent(result.probs[i])}</span>
              <span className="bar"><span style={{ transform: `scaleX(${result.probs[i]})` }} /></span>
            </li>
          ))}
        </ul>
        <p className="muted">{u("scores_note")} {u("always_one")}</p>
      </Card>

      <Card variants={card} whileHover={lift} className="card guide">
        <h3>{unsure ? w("unsure_guide", { problem: problem.name[lang].toLowerCase() }) : w("guide_title")}</h3>
        <div className="tabs" role="tablist" data-lenis-prevent>
          {(Object.keys(tabs) as (keyof typeof tabs)[]).map((name) => (
            <button key={name} type="button" role="tab" aria-selected={tab === name} onClick={() => setTab(name)}>
              {tab === name && <motion.span layoutId="tab-pill" className="tab-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span>{tabs[name]}</span>
            </button>
          ))}
        </div>
        <motion.div role="tabpanel" key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          {tab === "products" && <p className="card-label">{w("look_for")}</p>}
          <ul className="list">{problem[tab][lang].map((item) => <li key={item}>{item}</li>)}</ul>
          {tab === "signs" && (
            <>
              <p className="card-label">{u("causes")}</p>
              <ul className="list">{problem.causes[lang].map((item) => <li key={item}>{item}</li>)}</ul>
            </>
          )}
          {tab === "products" && <p className="muted">{u("products_note")}</p>}
        </motion.div>
        {problem.timeline && <p><strong>{u("timeline")}:</strong> {problem.timeline[lang]}</p>}
        <Link className="button" href={`/ingredients?problem=${key}`}>{w("check_products")}</Link>
      </Card>

      <Card variants={card} whileHover={lift} className="card type">
        <h3>{u("your_type")}: {type.name[lang]}</h3>
        <p>{type.tip[lang]}</p>
        {skin.sensitive && <p>{KB.sensitive_tip[lang]}</p>}
      </Card>

      <Card variants={card} whileHover={lift} className="card doctor">
        <h3>{u("see_doctor")}</h3>
        <p>{problem.see_doctor[lang]}</p>
        <p>{KB.general_warning[lang]}</p>
        <details>
          <summary>{u("sources")}</summary>
          <ul className="list">
            {sources.map((s) => <li key={s}><a href={KB.sources[s].url} target="_blank" rel="noreferrer">{KB.sources[s].title}</a></li>)}
          </ul>
        </details>
      </Card>

      {history.length > 1 && (
        <motion.div className="history" variants={card}>
          <h3>{u("history")}</h3>
          <ul>
            {history.map((item, i) => (
              <li key={i}>
                <button type="button" aria-pressed={item === result} onClick={() => onPick(item)}>
                  <Picture image={item.image} />
                  <span>{KB.problems[CLASSES[topOf(item.probs)]].name[lang]} {percent(item.probs[topOf(item.probs)])}</span>
                </button>
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      <motion.div className="actions results-actions" variants={card}>
        <button type="button" className="button primary" onClick={onAgain}>{w("again")}</button>
        <button type="button" className="button" onClick={onNewPhoto}>{w("new_photo")}</button>
        <p className="muted">{w("time", { ms: result.ms })}</p>
      </motion.div>
    </motion.div>
  );
}

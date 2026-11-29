"use client";
// Gerak dari referensi design/:
//   - kata judul menyala violet lalu merah muda saat masuk layar (BeautyStudio 8.10)
//   - label tombol bergulir huruf per huruf saat disentuh kursor (BeautyStudio 8.7)
//   - kartu langkah menumpuk, yang lama mengecil dan miring saat tertutup (BeautyStudio 8.14, versi ringan)
// Lenis menghaluskan scroll sedikit saja. Semua gerak mati kalau pengguna memilih "kurangi gerakan".
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

let lenis: Lenis | null = null;

export const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Gulir ke sebuah elemen, lewat Lenis kalau aktif. */
export function scrollToElement(element: HTMLElement | null, offset = -96) {
  if (!element) return;
  if (lenis) lenis.scrollTo(element, { offset, duration: 0.6 });
  else window.scrollTo({ top: element.getBoundingClientRect().top + scrollY + offset, behavior: reducedMotion() ? "auto" : "smooth" });
}

/** Pasang Lenis sekali untuk seluruh halaman, digerakkan oleh jam GSAP supaya ScrollTrigger sinkron.
 *  Di layar sentuh scroll bawaan HP dipakai apa adanya. */
export function SmoothScroll() {
  useEffect(() => {
    if (reducedMotion()) return;
    lenis = new Lenis({ lerp: 0.22, wheelMultiplier: 1.05, smoothWheel: true, syncTouch: false });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
    };
  }, []);
  return null;
}

/** Judul yang kata-katanya menyala bergantian saat pertama kali terlihat. */
export function FlashHeading({ text, accent, as: Tag = "h2", id, className }: { text: string; accent?: string; as?: "h1" | "h2"; id?: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useGSAP(
    () => {
      if (reducedMotion()) return;
      const words = gsap.utils.toArray<HTMLElement>(".word");
      const style = getComputedStyle(document.documentElement);
      gsap.fromTo(
        words,
        { opacity: 0 },
        {
          keyframes: [
            { opacity: 1, color: style.getPropertyValue("--flash-a"), duration: 0.18 },
            { color: style.getPropertyValue("--flash-b"), duration: 0.08 },
            { color: "", duration: 0.2, clearProps: "color" },
          ],
          stagger: 0.09,
          ease: "power2.out",
          scrollTrigger: { trigger: ref.current, start: "top 90%", once: true },
        },
      );
    },
    { scope: ref, dependencies: [text, accent], revertOnUpdate: true },
  );
  const words = (value: string) =>
    value.split(" ").map((word, i) => (
      <span key={`${word}-${i}`}>
        <span className="word">{word}</span>{" "}
      </span>
    ));
  return (
    <Tag ref={ref} id={id} className={className}>
      {words(text)}
      {accent && <em>{words(accent)}</em>}
    </Tag>
  );
}

/** Label tombol yang bergulir huruf per huruf saat hover (hanya CSS, lihat .roll). */
export function Roll({ text }: { text: string }) {
  return (
    <span className="roll">
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {Array.from(text).map((letter, i) => (
          <span key={i} className="roll-letter" data-letter={letter === " " ? " " : letter} style={{ transitionDelay: `${i * 14}ms` }}>
            {letter === " " ? " " : letter}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Kartu [data-stack] menumpuk: saat kartu berikutnya naik, kartu di bawahnya mengecil dan miring. */
export function useStack(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      if (reducedMotion()) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-stack]");
      cards.slice(0, -1).forEach((card, i) => {
        // nilai awal ditulis jelas: tanpa itu GSAP menganggap brightness mulai dari 0 (kartu jadi hitam)
        gsap.fromTo(
          card.firstElementChild,
          { scale: 1, rotate: 0, filter: "brightness(1)" },
          {
            scale: 0.9 + i * 0.015,
            rotate: i % 2 ? 2 : -2,
            filter: "brightness(0.94)",
            ease: "none",
            scrollTrigger: { trigger: cards[i + 1], start: "top 85%", end: "top 20%", scrub: true },
          },
        );
      });
    },
    { scope },
  );
}

// ---------------- tema ----------------
export type Theme = "light" | "dark";
const ThemeContext = createContext<{ theme: Theme; toggle: () => void }>({ theme: "light", toggle: () => {} });

/** Skrip kecil di <head>: pasang tema sebelum halaman tampil, supaya tidak berkedip. */
export const themeScript = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => setTheme((document.documentElement.dataset.theme as Theme) || "light"), []);
  const toggle = useCallback(() => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("theme", next);
      return next;
    });
  }, []);
  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

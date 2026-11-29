"use client";
// Gerak halaman: Lenis (smooth scroll), GSAP ScrollTrigger (elemen muncul satu per satu saat di-scroll),
// dan tema terang atau gelap. Semua gerak mati kalau pengguna memilih "kurangi gerakan".
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode, type RefObject } from "react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

let lenis: Lenis | null = null;

export const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Gulir ke sebuah elemen, lewat Lenis kalau aktif. */
export function scrollToElement(element: HTMLElement | null, offset = -96) {
  if (!element) return;
  if (lenis) lenis.scrollTo(element, { offset, duration: 0.6 });
  else window.scrollTo({ top: element.getBoundingClientRect().top + scrollY + offset, behavior: reducedMotion() ? "auto" : "smooth" });
}

/** Pasang Lenis sekali untuk seluruh halaman, digerakkan oleh jam GSAP supaya ScrollTrigger sinkron. */
export function SmoothScroll() {
  useEffect(() => {
    if (reducedMotion()) return;
    // lerp lebih besar = scroll cepat mengikuti roda mouse, hanya sedikit dihaluskan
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

/** Elemen bertanda [data-reveal] di dalam scope muncul satu per satu saat masuk layar. */
export function useReveal(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      if (reducedMotion()) return;
      const items = gsap.utils.toArray<HTMLElement>("[data-reveal]");
      gsap.set(items, { autoAlpha: 0, y: 28 });
      ScrollTrigger.batch(items, {
        start: "top 88%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.09, overwrite: true, clearProps: "transform" }),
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

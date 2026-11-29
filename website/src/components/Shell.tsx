"use client";
import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/motion";

function ThemeButton() {
  const { theme, toggle } = useTheme();
  const { w } = useI18n();
  const dark = theme === "dark";
  return (
    <button type="button" className="icon-button" onClick={toggle} aria-label={dark ? w("theme_light") : w("theme_dark")} title={dark ? w("theme_light") : w("theme_dark")}>
      <motion.svg key={theme} viewBox="0 0 24 24" width="18" height="18" initial={{ rotate: -90, scale: 0.6, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 24 }}>
        {dark ? (
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="12" y1="2.8" x2="12" y2="5" transform={`rotate(${a} 12 12)`} />)}
          </g>
        ) : (
          <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z" fill="currentColor" />
        )}
      </motion.svg>
    </button>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { lang, setLang, w } = useI18n();
  const path = usePathname();
  const [hover, setHover] = useState<string | null>(null);
  const links = [
    { href: "/", label: w("nav_home") },
    { href: "/analyze", label: w("nav_photo") },
    { href: "/ingredients", label: w("nav_ingredients") },
  ];
  const active = hover ?? path;

  return (
    <>
      <header className="nav glass">
        <Link href="/" className="brand" aria-label="SkinSight">
          <img src="/mochi-icon.svg" alt="" width={30} height={34} />
          <span>SkinSight</span>
        </Link>
        <LayoutGroup>
          <nav className="nav-links" aria-label="Menu" onMouseLeave={() => setHover(null)}>
            {links.map((link) => (
              <Link key={link.href} href={link.href} aria-current={path === link.href ? "page" : undefined} onMouseEnter={() => setHover(link.href)}>
                {active === link.href && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="nav-label">{link.label}</span>
              </Link>
            ))}
          </nav>
        </LayoutGroup>
        <div className="nav-tools">
          <div className="lang" role="group" aria-label="Language">
            {(["id", "en"] as const).map((code) => (
              <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)}>
                {lang === code && <motion.span layoutId="lang-pill" className="lang-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span>{code.toUpperCase()}</span>
              </button>
            ))}
          </div>
          <ThemeButton />
        </div>
      </header>
      <main>{children}</main>
      <footer className="footer">
        <img src="/mochi-icon.svg" alt="" width={26} height={30} />
        <p>{w("footer")}</p>
      </footer>
    </>
  );
}

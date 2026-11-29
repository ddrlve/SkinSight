"use client";
// Nav kapsul di atas (Bevel). Di HP, menu pindah ke tab bar di bawah supaya selalu muat dan terjangkau ibu jari.
import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/motion";

const spring = { type: "spring" as const, stiffness: 420, damping: 36 };

const ICONS = {
  "/": <path d="M4 11.5 12 5l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4v-5h-5v5h-4A1.5 1.5 0 0 1 4 19Z" />,
  "/analyze": (
    <>
      <path d="M4 8V6.5A2.5 2.5 0 0 1 6.5 4H8M16 4h1.5A2.5 2.5 0 0 1 20 6.5V8M20 16v1.5a2.5 2.5 0 0 1-2.5 2.5H16M8 20H6.5A2.5 2.5 0 0 1 4 17.5V16" />
      <circle cx="12" cy="12" r="3.6" />
    </>
  ),
  "/ingredients": <path d="M10 4h4M11 4v5.2L6.4 17a2 2 0 0 0 1.7 3h7.8a2 2 0 0 0 1.7-3L13 9.200V4M8.5 14.500h7" />,
};

function ThemeButton() {
  const { theme, toggle } = useTheme();
  const { w } = useI18n();
  const dark = theme === "dark";
  const label = dark ? w("theme_light") : w("theme_dark");
  return (
    <button type="button" className="icon-button" onClick={toggle} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        {dark ? (
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="12" y1="2.8" x2="12" y2="5" transform={`rotate(${a} 12 12)`} />)}
          </g>
        ) : (
          <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z" fill="currentColor" />
        )}
      </svg>
    </button>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { lang, setLang, w } = useI18n();
  const path = usePathname();
  const links = [
    { href: "/" as const, label: w("nav_home") },
    { href: "/analyze" as const, label: w("nav_photo") },
    { href: "/ingredients" as const, label: w("nav_ingredients") },
  ];

  const menu = (id: string, icons: boolean) => (
    <LayoutGroup id={id}>
      {links.map((link) => (
        <Link key={link.href} href={link.href} aria-current={path === link.href ? "page" : undefined}>
          {path === link.href && <motion.span layoutId="pill" className="pill" transition={spring} />}
          {icons && (
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {ICONS[link.href]}
            </svg>
          )}
          <span className="pill-label">{link.label}</span>
        </Link>
      ))}
    </LayoutGroup>
  );

  return (
    <>
      <header className="nav glass">
        <Link href="/" className="brand">
          <img src="/mochi-icon.svg" alt="" width={30} height={34} />
          <span>SkinSight</span>
        </Link>
        <nav className="nav-links" aria-label="Menu">{menu("top", false)}</nav>
        <div className="nav-tools">
          <div className="lang" role="group" aria-label="Language">
            {(["id", "en"] as const).map((code) => (
              <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)}>{code.toUpperCase()}</button>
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
      <nav className="tabbar glass" aria-label="Menu">{menu("bottom", true)}</nav>
    </>
  );
}

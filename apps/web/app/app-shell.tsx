"use client";

import { useTrajectory } from "../lib/trajectory";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import styles from "./app-shell.module.css";
import { PlanContextBar } from "./plan-context-bar";
import { useDisplayMode } from "../lib/display-mode";

/* Solo rutas que existen. No se añaden destinos futuros —Progreso, Logros,
   Calendario— como botones inertes: un enlace que no lleva a ninguna parte es
   peor que su ausencia. */
type NavItem = {
  href: string;
  label: string;
  shortLabel: string;
  /* Símbolo dibujado en SVG inline: tres trazos simples heredando
     `currentColor`, sin librería de iconos ni fuente adicional. */
  icon: ReactNode;
};

const NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    label: "Plan",
    shortLabel: "Plan",
    icon: (
      <>
        <path d="m10 3.5 7 3.8-7 3.8-7-3.8 7-3.8ZM3 10.7l7 3.8 7-3.8M3 14l7 3.8 7-3.8" />
      </>
    ),
  },
  {
    href: "/grafo",
    label: "Mapa de Prerrequisitos",
    shortLabel: "Mapa",
    icon: (
      <>
        <circle cx="5" cy="5.5" r="2" />
        <circle cx="15" cy="10" r="2" />
        <circle cx="5" cy="14.5" r="2" />
        <path d="M7 6.4 13 9.1M7 13.6 13 10.9" />
      </>
    ),
  },
  {
    href: "/explorar",
    label: "Trayectoria Curricular",
    shortLabel: "Trayectoria",
    icon: (
      <>
        <circle cx="10" cy="4.5" r="2" />
        <circle cx="5" cy="15" r="2" />
        <circle cx="15" cy="15" r="2" />
        <path d="M10 6.5v3.5M10 10H5v3M10 10h5v3" />
      </>
    ),
  },
];

/* Coincidencia exacta en la raíz —si no, "/" quedaría activa en todas las
   rutas— y por prefijo de segmento en las demás, para que una futura subruta
   siga marcando su sección. */
function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand() {
  return <span className={styles.brand}>
    <span className={styles.brandMark} aria-hidden="true">✳</span>
    <span className={styles.brandName}>Sidera<span className={styles.brandDot} aria-hidden="true">.</span></span>
  </span>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { program } = useTrajectory();
  const { fullView, toggle } = useDisplayMode();
  const pathname = usePathname() ?? "/";
  const [collapsed, setCollapsed] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const shell = shellRef.current;
    const chrome = chromeRef.current;
    if (!shell || !chrome) return;
    const measure = () => shell.style.setProperty("--sm-header-height", `${chrome.offsetHeight}px`);
    const observer = new ResizeObserver(measure);
    observer.observe(chrome);
    measure();
    return () => observer.disconnect();
  }, []);
  const navLinks = (compact = false) =>
    NAV_ITEMS.map((item) => {
      const active = isActiveRoute(pathname, item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          className={styles.navLink}
          /* Señal semántica de ruta activa, independiente del color. */
          aria-current={active ? "page" : undefined}
          aria-label={compact ? item.label : undefined}
          /* Colapsada, el nombre no se ve: el título accesible lo aporta el
             propio texto del enlace, que sigue en el DOM (ver .navLabel). */
          title={!compact && collapsed ? item.label : undefined}
        >
          <svg
            className={styles.navIcon}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {item.icon}
          </svg>
          <span className={styles.navLabel}>{compact ? item.shortLabel : item.label}</span>
        </Link>
      );
    });

  return (
    <div ref={shellRef} data-se="" data-se-mobile="" data-program={program.id} className={styles.shell} data-collapsed={collapsed ? "true" : undefined}>
      <a className={styles.skipLink} href="#contenido-principal">
        Saltar al contenido
      </a>

      {/* Sidebar de escritorio. `sticky` y no `fixed`: así el documento
          conserva su flujo normal, del que dependen el scroll vertical y el
          `window.scrollTo` con que /explorar hace pan y centra materias. */}
      <aside className={styles.sidebar} aria-label="Navegación principal">
        {/* El control de colapso vive junto a la identidad, no al pie: se ve de
            inmediato y se lee como control DEL panel, separado de los tres
            destinos de navegación. */}
        <div className={styles.sidebarHeader}>
          <Brand />

          <button
            type="button"
            className={styles.collapseButton}
            onClick={() => setCollapsed((current) => !current)}
            /* Sin texto visible: el nombre accesible lo aporta el `aria-label`,
               que además cambia de semántica según el estado. */
            aria-label={
              collapsed ? "Expandir navegación" : "Contraer navegación"
            }
            aria-expanded={!collapsed}
          >
            <svg
              className={styles.collapseIcon}
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5.5 7.5 10l4.5 4.5" />
            </svg>
          </button>
        </div>

        <nav className={styles.nav}>{navLinks()}</nav>
      </aside>

      <div className={styles.content} id="contenido-principal" tabIndex={-1}>
        <header ref={chromeRef} className={`${styles.chrome} sm-header`} data-sticky-chrome>
          <div className={`${styles.topBar} sm-legacy-top`}>
            <Brand />
            <button type="button" className={styles.viewModeButton} onClick={toggle} aria-pressed={fullView}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                {fullView ? <><rect x="5" y="2" width="10" height="16" rx="2" /><path d="M8 15h4" /></> : <path d="M7 3H3v4m10-4h4v4M3 13v4h4m10-4v4h-4" />}
              </svg>
              {fullView ? "Vista móvil" : "Vista completa"}
            </button>
          </div>
          <PlanContextBar mobileBrand={<Brand />} />
          <nav className={`${styles.mobileNav} sm-nav`} aria-label="Navegación principal">{navLinks(true)}</nav>
        </header>
        {children}
      </div>
    </div>
  );
}

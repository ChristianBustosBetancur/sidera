import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { TrajectoryProvider } from "../lib/trajectory";
import { DisplayModeProvider } from "../lib/display-mode";
import { AppShell } from "./app-shell";
import "./globals.css";
import "./mobile-layout.css";
import styles from "./layout.module.css";

export const metadata: Metadata = {
  title: "Plan curricular | Sidera",
  description: "Explora los planes de Ciencias de la Computación y Matemáticas de la Universidad Nacional de Colombia, sede Medellín",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  userScalable: true,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es">
      <body>
        {/* El shell envuelve a las tres vistas desde el layout raíz: la
            navegación vive en un solo sitio y no se duplica por página. */}
        <TrajectoryProvider>
          <DisplayModeProvider>
            <AppShell>{children}</AppShell>
          </DisplayModeProvider>
        </TrajectoryProvider>
        {process.env.VERCEL_ENV !== "production" ? (
          <aside className={`${styles.previewBadge} sm-preview-badge`}>
            <span aria-hidden="true">🚧</span> Sidera Preview · En desarrollo
          </aside>
        ) : null}
      </body>
    </html>
  );
}

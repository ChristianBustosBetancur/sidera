export function observeGraphMotion(viewport: HTMLElement) {
  let visible = typeof IntersectionObserver !== "function";
  const media = matchMedia("(prefers-reduced-motion: reduce)");

  function sync() {
    viewport.dataset.seMotion = visible && !document.hidden && !media.matches ? "on" : "off";
  }

  const observer = typeof IntersectionObserver === "function"
    ? new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        sync();
      })
    : undefined;

  observer?.observe(viewport);
  document.addEventListener("visibilitychange", sync);
  media.addEventListener("change", sync);
  sync();

  return () => {
    observer?.disconnect();
    document.removeEventListener("visibilitychange", sync);
    media.removeEventListener("change", sync);
    delete viewport.dataset.seMotion;
  };
}

export const CLEAR_SEARCH_EVENT = "catalogo:limpiar-busqueda";
const KEY = "ultima-busqueda";

// Se pierde al recargar la página; entonces "Volver" va al catálogo en vez de salir del sitio.
let openedFromApp = false;

/** Guarda la búsqueda en la dirección para recuperarla al volver. */
export function rememberSearch(query: string) {
  const url = query ? `/?q=${encodeURIComponent(query)}` : "/";
  if (window.location.pathname === "/" && window.location.pathname + window.location.search !== url) {
    window.history.replaceState(null, "", url);
  }
  try {
    sessionStorage.setItem(KEY, url);
  } catch {}
}

export function markOpenedFromApp() {
  openedFromApp = true;
}

export function goBack(router: { back(): void; push(url: string): void }) {
  if (openedFromApp && window.history.length > 1) return router.back();
  let url = "/";
  try {
    url = sessionStorage.getItem(KEY) ?? "/";
  } catch {}
  router.push(url);
}

export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]") !== null;

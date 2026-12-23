/** Quita acentos, mayúsculas, espacios y guiones. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s\-\u2010-\u2015\u2212_]/g, "");
}

type Searchable = { sku: string; name: string; category: string };
/** words: cada palabra. tails: el texto sin espacios desde cada palabra hasta el final. */
type Text = { words: string[]; tails: string[] };
export type Indexed<T> = { item: T; sku: string; name: Text; category: Text };

function toText(text: string): Text {
  const words = text.split(/[\s\-\u2010-\u2015\u2212_]+/).map(normalize).filter(Boolean);
  return { words, tails: words.map((_, i) => words.slice(i).join("")) };
}

export function buildIndex<T extends Searchable>(items: T[]): Indexed<T>[] {
  return items.map((item) => ({
    item,
    sku: normalize(item.sku),
    name: toText(item.name),
    category: toText(item.category),
  }));
}

/**
 * Coincide dentro de una palabra, o cruzando palabras si empieza al inicio de una.
 * Así "tv55" encuentra "TV 55", pero "ropa" no encuentra "cueRO PAra".
 */
const has = (t: Text, q: string) => t.words.some((w) => w.includes(q)) || t.tails.some((w) => w.startsWith(q));

function score(e: Indexed<unknown>, whole: string, words: string[]): number {
  if (e.sku === whole) return 0;
  if (e.sku.startsWith(whole)) return 1;
  if (e.sku.includes(whole)) return 2;
  if (e.name.tails[0]?.startsWith(whole)) return 3;
  if (has(e.name, whole)) return 4;
  if (has(e.category, whole)) return 5;
  // Varias palabras en cualquier orden: "mabe estufa".
  if (words.length > 1 && words.every((w) => e.sku.includes(w) || has(e.name, w) || has(e.category, w))) {
    return 6;
  }
  return -1;
}

/** Coincidencias por SKU primero, luego nombre, luego categoría. */
export function search<T>(index: Indexed<T>[], query: string): T[] {
  const whole = normalize(query);
  if (!whole) return index.map((e) => e.item);
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  return index
    .map((e) => ({ e, s: score(e, whole, words) }))
    .filter((r) => r.s >= 0)
    .sort((a, b) => a.s - b.s)
    .map((r) => r.e.item);
}

import type { SpecInput } from "./validate";

export const CSV_COLUMNS = [
  "sku",
  "nombre",
  "descripcion",
  "categoria",
  "precio",
  "precio_final",
  "existencias",
  "imagen",
  "especificaciones",
] as const;
export type CsvColumn = (typeof CSV_COLUMNS)[number];

/** Excel guarda a veces en UTF-8 y a veces en Windows-1252: se aceptan ambos. */
export function decodeCsv(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** Elige el separador que más aparece en el encabezado, fuera de comillas. */
export function detectSeparator(text: string): string {
  const counts: Record<string, number> = { ",": 0, ";": 0, "\t": 0 };
  let quoted = false;
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && (ch === "\n" || ch === "\r")) break;
    else if (!quoted && ch in counts) counts[ch]++;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

/** Devuelve las filas, o null si quedó una comilla sin cerrar. */
export function parseCsv(text: string, sep: string): string[][] | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
    i++;
  }
  if (quoted) return null;
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** "Precio Final" -> "precio_final" */
export function normalizeHeader(h: string): string {
  return h
    .replace(/^\ufeff/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export function toCsv(rows: string[][], sep: string): string {
  const cell = (v: string) => {
    // Evita que Excel ejecute como fórmula un texto que empieza con = + - @
    const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
    return /["\r\n,;\t]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  // El BOM inicial hace que Excel reconozca los acentos.
  return "\ufeff" + rows.map((r) => r.map(cell).join(sep)).join("\r\n") + "\r\n";
}

/** Deshace la protección que agrega toCsv. */
export const cleanCell = (v: string) => (/^'[=+\-@]/.test(v) ? v.slice(1) : v).trim();

const esc = (s: string, re: RegExp) => s.replace(re, "\\$&");

/** "Clave: Valor | Clave: Valor". Los signos | y : dentro de un texto llevan \ antes. */
export function specsToText(specs: SpecInput[]): string {
  return specs.map((s) => `${esc(s.name, /[\\|:]/g)}: ${esc(s.value, /[\\|]/g)}`).join(" | ");
}

/** null si alguna parte no tiene la forma "Clave: Valor". */
export function textToSpecs(text: string): SpecInput[] | null {
  const specs: SpecInput[] = [];
  let name: string | null = null;
  let buffer = "";
  const flush = () => {
    if (name === null) return buffer.trim() === "";
    if (!name.trim()) return false;
    if (buffer.trim()) specs.push({ name: name.trim(), value: buffer.trim() });
    return true;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\" && /[\\|:]/.test(text[i + 1] ?? "")) buffer += text[++i];
    else if (ch === "|") {
      if (!flush()) return null;
      name = null;
      buffer = "";
    } else if (ch === ":" && name === null) {
      name = buffer;
      buffer = "";
    } else buffer += ch;
  }
  return flush() ? specs : null;
}

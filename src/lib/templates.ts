export type Template = {
  id: string;
  label: string;
  /** Palabras que sugieren la plantilla (sin acentos, en singular). */
  keywords: string[];
  fields: [name: string, hint: string][];
};

export const TEMPLATES: Template[] = [
  {
    id: "camas",
    label: "Camas",
    keywords: ["cama", "base de cama", "litera", "box spring", "cabecera", "camarote"],
    fields: [
      ["Tamaño", "Queen (1.60 × 2.00 m)"],
      ["Material de la base", "Madera de pino"],
      ["Tapizado", "Tela gris antimanchas"],
      ["Color", "Gris"],
      ["Incluye", "Base, cabecera y 2 almohadas"],
      ["Altura", "60 cm"],
      ["Peso que soporta", "250 kg"],
      ["Garantía", "5 años"],
    ],
  },
  {
    id: "colchones",
    label: "Colchones",
    keywords: ["colchon", "colchoneta", "topper"],
    fields: [
      ["Tamaño", "Matrimonial (1.40 × 1.90 m)"],
      ["Firmeza", "Semifirme"],
      ["Tipo", "Resortes ensacados"],
      ["Altura", "28 cm"],
      ["Tela", "Jacquard acolchado"],
      ["Lados de uso", "Doble lado"],
      ["Garantía", "10 años"],
    ],
  },
  {
    id: "sala",
    label: "Sala",
    keywords: ["sala", "sofa", "sofa cama", "sillon", "reclinable", "love seat", "loveseat", "mesa de centro"],
    fields: [
      ["Piezas", "Sofá de 3 y sofá de 2 plazas"],
      ["Capacidad", "5 personas"],
      ["Material", "Tela tipo lino"],
      ["Estructura", "Madera de pino curada"],
      ["Color", "Beige"],
      ["Medidas", "2.10 × 0.90 × 0.85 m"],
      ["Garantía", "1 año"],
    ],
  },
  {
    id: "comedor",
    label: "Comedor",
    keywords: ["comedor", "silla de comedor", "mesa de comedor", "silla", "mesa", "desayunador"],
    fields: [
      ["Capacidad", "6 personas"],
      ["Incluye", "Mesa y 6 sillas"],
      ["Material de la mesa", "Vidrio templado de 8 mm"],
      ["Material de las sillas", "Metal con asiento tapizado"],
      ["Medidas de la mesa", "1.50 × 0.90 × 0.75 m"],
      ["Color", "Nogal"],
      ["Garantía", "1 año"],
    ],
  },
  {
    id: "dormitorio",
    label: "Dormitorio",
    keywords: ["ropero", "closet", "comoda", "gavetero", "mesa de noche", "tocador", "armario", "dormitorio"],
    fields: [
      ["Material", "Melamina de 15 mm"],
      ["Puertas", "3 puertas"],
      ["Gavetas", "4 gavetas con riel metálico"],
      ["Medidas", "1.35 × 0.47 × 1.80 m"],
      ["Color", "Blanco"],
      ["Requiere armado", "Sí"],
      ["Garantía", "1 año"],
    ],
  },
  {
    id: "hogar",
    label: "Otros muebles",
    keywords: ["mueble", "librera", "estante", "escritorio", "zapatera", "repisa", "gabinete", "alacena", "silla de oficina", "mueble de cocina", "centro de entretenimiento"],
    fields: [
      ["Uso", "Mueble para TV de hasta 65\""],
      ["Material", "MDF laminado"],
      ["Medidas", "1.60 × 0.40 × 0.55 m"],
      ["Color", "Roble"],
      ["Peso que soporta", "40 kg"],
      ["Requiere armado", "Sí"],
      ["Garantía", "1 año"],
    ],
  },
  {
    id: "electrodomesticos",
    label: "Electrodomésticos",
    keywords: ["electrodomestico", "linea blanca", "estufa", "refrigeradora", "refrigerador", "refri", "lavadora", "secadora", "microondas", "horno", "licuadora", "freidora", "congelador", "campana", "cafetera", "ventilador", "plancha", "aire acondicionado", "batidora", "arrocera"],
    fields: [
      ["Marca", "Mabe"],
      ["Capacidad", "6 quemadores / 14 pies³ / 18 kg"],
      ["Tipo de energía", "Gas propano"],
      ["Voltaje", "110 V"],
      ["Medidas", "76 × 93 × 66 cm"],
      ["Color", "Acero inoxidable"],
      ["Funciones", "Encendido electrónico y horno"],
      ["Garantía", "1 año"],
    ],
  },
  {
    id: "electronica",
    label: "Electrónica",
    keywords: ["electronica", "televisor", "television", "tv", "pantalla", "celular", "telefono", "laptop", "computadora", "tablet", "bocina", "audifono", "barra de sonido", "consola", "camara", "smartwatch", "impresora", "monitor"],
    fields: [
      ["Marca", "Samsung"],
      ["Pantalla", "55 pulgadas"],
      ["Resolución", "4K UHD"],
      ["Memoria y almacenamiento", "8 GB RAM / 256 GB"],
      ["Conexiones", "3 HDMI, 2 USB, Wi-Fi, Bluetooth"],
      ["Batería", "5,000 mAh"],
      ["Color", "Negro"],
      ["Garantía", "1 año"],
    ],
  },
];

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Gana la palabra que aparece primero; si empatan, la frase más larga. */
function match(text: string): string | null {
  const t = plain(text);
  let best: { id: string; at: number; length: number } | null = null;
  for (const template of TEMPLATES) {
    for (const k of template.keywords) {
      // Acepta plurales en cada palabra: "camas", "sillones", "mesas de noche".
      const pattern = k.split(" ").map((w) => `${w}(?:s|es)?`).join("\\s+");
      const m = new RegExp(`(?:^|[^a-z0-9])(${pattern})(?![a-z0-9])`).exec(t);
      if (!m) continue;
      const at = m.index + m[0].length - m[1].length;
      if (!best || at < best.at || (at === best.at && m[1].length > best.length)) {
        best = { id: template.id, at, length: m[1].length };
      }
    }
  }
  return best?.id ?? null;
}

export function suggestTemplate(name: string, category: string): string | null {
  return match(name) ?? match(category);
}

export const DEFAULT_CATEGORIES = [
  "Electrodomésticos",
  "Electrónica",
  "Camas",
  "Colchones",
  "Sala",
  "Comedor",
  "Dormitorio",
  "Muebles",
  "Accesorios para el hogar",
  "Aire libre y juguetes deportivos",
];

// Agrega los productos de muestra. Si un SKU ya existe, no lo toca.
import { PrismaClient } from "@prisma/client";
import { DETALLE, anotarError } from "../scripts/preparar.mjs";

/** [sku, nombre, categoría, precio, precio final o null, existencias, imagen, descripción, especificaciones] */
const PRODUCTS = [
  ["EMA5105SN1", "Estufa de gas Mabe de 6 quemadores", "Electrodomésticos", 6899, 5999, 8, "estufa",
    "Estufa de gas de 30 pulgadas con horno amplio y acabado inoxidable. Práctica para cocinar varios platillos a la vez y fácil de limpiar.",
    { Marca: "Mabe", Quemadores: "6", "Tipo de gas": "Propano", Encendido: "Electrónico", Horno: "Con luz y ventana panorámica", Medidas: "76 × 93 × 66 cm", Color: "Acero inoxidable", Garantía: "1 año" }],
  ["RFT-1400IX", "Refrigeradora de 14 pies con dos puertas", "Electrodomésticos", 5499, 4899, 4, "refrigeradora",
    "Refrigeradora sin escarcha, con congelador superior y cajón para verduras. Buen espacio para una familia de 4 a 5 personas.",
    { Capacidad: "14 pies³", Enfriamiento: "Sin escarcha (No Frost)", Voltaje: "110 V", Medidas: "61 × 168 × 67 cm", Color: "Gris inoxidable", Garantía: "1 año, 10 años en compresor" }],
  ["LVD-18KGB", "Lavadora automática de carga frontal 18 kg", "Electrodomésticos", 6250, null, 2, "lavadora",
    "Lavadora silenciosa de carga frontal. Incluye ciclo rápido de 15 minutos y ciclo para edredones.",
    { Capacidad: "18 kg", Ciclos: "14", Motor: "Inverter", Voltaje: "110 V", Medidas: "60 × 85 × 62 cm", Color: "Blanco", Garantía: "1 año, 10 años en motor" }],
  ["MCO-11NG", "Horno microondas digital 1.1 pies", "Electrodomésticos", 1099, 949, 15, "microondas",
    "Microondas con panel digital, bloqueo para niños y programas para palomitas, bebidas y recalentar.",
    { Capacidad: "1.1 pies³", Potencia: "1,000 W", "Niveles de potencia": "10", Voltaje: "110 V", Color: "Negro", Garantía: "1 año" }],
  ["TV55-4KSM", "Televisor Smart TV 55 pulgadas 4K", "Electrónica", 4299, 3799, 6, "televisor",
    "Pantalla 4K con aplicaciones de video ya instaladas, control por voz y conexión Wi-Fi.",
    { Pantalla: "55 pulgadas", Resolución: "4K UHD (3840 × 2160)", Conexiones: "3 HDMI, 2 USB, Wi-Fi, Bluetooth", Sonido: "20 W", Montaje: "VESA 200 × 200", Garantía: "1 año" }],
  ["CEL-A256N", "Celular liberado 256 GB, 8 GB de RAM", "Electrónica", 2499, null, 12, "celular",
    "Teléfono liberado para cualquier compañía. Incluye cable USB-C, protector y vidrio templado.",
    { Pantalla: "6.6 pulgadas, 120 Hz", Memoria: "8 GB RAM / 256 GB", Cámara: "50 MP", Batería: "5,000 mAh", SIM: "Doble SIM", Color: "Azul noche", Garantía: "1 año" }],
  ["LAP-15R7", "Laptop 15.6 pulgadas, 16 GB de RAM", "Electrónica", 6799, 6299, 1, "laptop",
    "Laptop para estudio, oficina y diseño básico. Teclado en español y Windows 11 instalado.",
    { Pantalla: "15.6 pulgadas Full HD", Procesador: "8 núcleos", "Memoria RAM": "16 GB", Almacenamiento: "SSD de 512 GB", Sistema: "Windows 11", Peso: "1.7 kg", Garantía: "1 año" }],
  ["SAL-MILAN3", "Sofá Milán de 3 plazas", "Sala", 3950, 3450, 3, "sala",
    "Sofá cómodo con cojines de alta densidad y tela fácil de limpiar. Incluye un cojín decorativo.",
    { Capacidad: "3 personas", Material: "Tela tipo lino", Estructura: "Madera de pino curada", Medidas: "2.10 × 0.90 × 0.85 m", Color: "Beige", Garantía: "1 año" }],
  ["COM-ROBLE6", "Comedor Antigua de 6 sillas", "Comedor", 4750, null, 2, "comedor",
    "Juego de comedor de madera con sillas tapizadas. Mesa firme para uso diario y reuniones familiares.",
    { Capacidad: "6 personas", Incluye: "Mesa y 6 sillas", Material: "Madera de caucho", "Medidas de la mesa": "1.50 × 0.90 × 0.76 m", Color: "Nogal", Garantía: "1 año" }],
  ["ROP-3P3G", "Ropero de 3 puertas y 3 gavetas", "Dormitorio", 2150, 1895, 5, "ropero",
    "Ropero amplio con tubo para colgar, repisas y gavetas con riel metálico. Se entrega con instructivo de armado.",
    { Material: "Melamina de 15 mm", Puertas: "3", Gavetas: "3", Medidas: "1.35 × 0.47 × 1.80 m", Color: "Blanco almendra", "Requiere armado": "Sí", Garantía: "1 año" }],
  ["MTV-160RB", "Mueble para TV de hasta 65 pulgadas", "Muebles", 1475, null, 0, "mueble-tv",
    "Mueble bajo con dos puertas y espacio abierto para consola o decodificador. Tiene salidas para cables.",
    { Uso: "TV de hasta 65 pulgadas", Material: "MDF laminado", Medidas: "1.60 × 0.40 × 0.55 m", "Peso que soporta": "40 kg", Color: "Roble", "Requiere armado": "Sí" }],
  ["CAM-QTAP16", "Cama Queen tapizada con cabecera", "Camas", 3299, 2899, 4, "cama",
    "Cama tapizada con cabecera acolchada y base reforzada. No incluye colchón.",
    { Tamaño: "Queen (1.60 × 2.00 m)", Tapizado: "Tela gris antimanchas", "Material de la base": "Madera de pino", "Peso que soporta": "250 kg", Incluye: "Base y cabecera", Garantía: "2 años" }],
  ["COL-MSF28", "Colchón Matrimonial semifirme", "Colchones", 2650, 2350, 7, "colchon",
    "Colchón de resortes ensacados con capa de espuma. Reduce el movimiento cuando la otra persona se da vuelta.",
    { Tamaño: "Matrimonial (1.40 × 1.90 m)", Firmeza: "Semifirme", Tipo: "Resortes ensacados", Altura: "28 cm", Tela: "Jacquard acolchado", Garantía: "10 años" }],
  ["TEN-RUN42", "Tenis deportivos para correr", "Zapatos", 549, 475, 18, "tenis",
    "Tenis livianos con suela amortiguada y tejido que deja respirar el pie.",
    { "Tallas disponibles": "38 a 43", Material: "Malla transpirable", Suela: "Goma con amortiguación", Género: "Unisex", Color: "Azul" }],
  ["ZAP-CUE40", "Zapato de vestir de cuero para hombre", "Zapatos", 625, null, 9, "zapato",
    "Zapato formal de cuero genuino con forro suave. Adecuado para oficina y eventos.",
    { "Tallas disponibles": "39 a 44", Material: "Cuero genuino", Suela: "Goma antideslizante", "Tipo de cierre": "Cordones", Color: "Café" }],
  ["CAM-OXF-CL", "Camisa Oxford de manga larga", "Ropa", 229, 189, 24, "camisa",
    "Camisa de algodón con bolsillo al frente. Fácil de combinar para trabajo o uso casual.",
    { "Tallas disponibles": "S, M, L, XL", Material: "100 % algodón", Corte: "Regular", Género: "Hombre", Color: "Celeste", Cuidado: "Lavar en agua fría" }],
  ["JEA-SLM32", "Pantalón de lona corte slim", "Ropa", 275, null, 20, "jean",
    "Pantalón de lona con un poco de elasticidad para mayor comodidad durante el día.",
    { "Tallas disponibles": "28 a 38", Material: "98 % algodón, 2 % elastano", Corte: "Slim", Género: "Hombre", Color: "Azul oscuro" }],
  ["CHU-IMP-NG", "Chumpa impermeable con forro", "Ropa", 465, 399, 2, "chumpa",
    "Chumpa para lluvia y frío, con forro interior suave y bolsillos con zíper.",
    { "Tallas disponibles": "M, L, XL", Material: "Poliéster impermeable", Forro: "Polar", Género: "Unisex", Color: "Negro", Cuidado: "No usar secadora" }],
];

const prisma = new PrismaClient();
let created = 0;
try {
  for (const [sku, name, category, price, finalPrice, stock, image, description, specs] of PRODUCTS) {
    const skuKey = sku.toLowerCase();
    if (await prisma.product.findUnique({ where: { skuKey }, select: { id: true } })) continue;
    await prisma.product.create({
      data: {
        sku,
        skuKey,
        name,
        category,
        price: price * 100,
        finalPrice: finalPrice === null ? null : finalPrice * 100,
        stock,
        description,
        image: `/muestras/${image}.svg`,
        specs: { create: Object.entries(specs).map(([n, value], position) => ({ name: n, value, position })) },
      },
    });
    created++;
  }
  console.log(`Productos de muestra agregados: ${created}. Ya existían y no se tocaron: ${PRODUCTS.length - created}.`);
} catch (error) {
  console.error("No se pudieron cargar los datos de muestra. ¿Ya ejecutaste \"npm run preparar\"?");
  anotarError(String(error));
  console.error(DETALLE);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}

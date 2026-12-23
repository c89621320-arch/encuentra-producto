// Prepara Prisma y crea o actualiza la base de datos sin borrar información.
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");

/** Las herramientas internas escriben en inglés: su detalle va a un archivo y no a la pantalla. */
export const REGISTRO = path.join(root, "data", "registro-errores.txt");
export const DETALLE = "El detalle técnico está en data\\registro-errores.txt";

export function anotarError(text) {
  mkdirSync(path.dirname(REGISTRO), { recursive: true });
  appendFileSync(REGISTRO, `\n=== ${new Date().toLocaleString("es-GT")} ===\n${text.trim()}\n`);
}

export function preparar() {
  mkdirSync(path.join(root, "data", "uploads"), { recursive: true });
  const prisma = path.join(root, "node_modules", "prisma", "build", "index.js");
  for (const args of [["generate"], ["migrate", "deploy"]]) {
    const r = spawnSync(process.execPath, [prisma, ...args], {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, PRISMA_HIDE_UPDATE_MESSAGE: "1", CHECKPOINT_DISABLE: "1" },
    });
    if (r.status !== 0) {
      anotarError(`${r.stdout ?? ""}\n${r.stderr ?? ""}\n${r.error ?? ""}`);
      throw new Error(`No se pudo preparar la base de datos. Si la aplicación está abierta, ciérrala e intenta de nuevo.\n${DETALLE}`);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  try {
    preparar();
    console.log("Base de datos lista.");
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}

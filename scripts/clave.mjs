// Crea o cambia la contraseña de administración. Solo se guarda su huella (scrypt), no el texto.
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";

const file = path.join(import.meta.dirname, "..", "data", ".clave.json");
const MIN = 8;

export const hayClave = () => existsSync(file);

function guardar(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  // Un secreto nuevo cierra las sesiones abiertas con la contraseña anterior.
  const secret = randomBytes(32).toString("hex");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ salt, hash, secret }), { mode: 0o600 });
}

export async function pedirClave() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      const text = (await rl.question(`\nEscribe la contraseña nueva (mínimo ${MIN} caracteres) y presiona Enter:\n> `)).normalize("NFC").trim();
      if (text.length >= MIN && text.length <= 200) {
        guardar(text);
        console.log("Contraseña guardada.");
        return;
      }
      console.log(`Debe tener entre ${MIN} y 200 caracteres.`);
    }
  } finally {
    rl.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  console.log("CONTRASEÑA PARA ADMINISTRAR EL CATÁLOGO");
  await pedirClave();
  console.log("Las sesiones abiertas se cerraron. No hace falta reiniciar el catálogo.");
}

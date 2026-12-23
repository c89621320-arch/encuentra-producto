import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const FILE = path.join(process.cwd(), "data", ".clave.json");
const COOKIE = "catalogo_sesion";
const SESSION_SECONDS = 30 * 24 * 60 * 60;
const MIN_LENGTH = 8;
const MAX_LENGTH = 200;
const MAX_FAILS = 5;
const WAIT_MS = 30_000;
let fails = 0;
let blockedUntil = 0;

const NO_PASSWORD = "Todavía no hay contraseña. Créala en la computadora con “Cambiar contrasena.bat”.";

type Stored = { salt: string; hash: string; secret: string };

/** Se lee cada vez: así un cambio vale de inmediato. */
async function load(): Promise<Stored | null> {
  try {
    const v = JSON.parse(await readFile(FILE, "utf8"));
    return v.salt && v.hash && v.secret ? v : null;
  } catch {
    return null;
  }
}

export const hasPassword = async () => (await load()) !== null;

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const clean = (text: string) => text.normalize("NFC").trim();

async function hashOf(text: string, salt: string): Promise<string> {
  return ((await promisify(scrypt)(text, salt, 64)) as Buffer).toString("hex");
}

const matches = async (text: string, stored: Stored) =>
  same(await hashOf(clean(text).slice(0, MAX_LENGTH), stored.salt), stored.hash);

/** Comprueba la contraseña contando los errores. Devuelve un mensaje, o null si es correcta. */
async function verify(text: string, stored: Stored, wrong: string): Promise<string | null> {
  if (Date.now() < blockedUntil) return "Demasiados intentos. Espera 30 segundos e intenta de nuevo.";
  // Se cuenta antes de comprobar, para que varios intentos simultáneos no evadan el límite.
  if (++fails >= MAX_FAILS) {
    fails = 0;
    blockedUntil = Date.now() + WAIT_MS;
  }
  if (!(await matches(text, stored))) return wrong;
  fails = 0;
  blockedUntil = 0;
  return null;
}

/** Mismo formato que scripts/clave.mjs. El secreto nuevo invalida las sesiones anteriores. */
async function store(text: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const secret = randomBytes(32).toString("hex");
  const temporary = `${FILE}.nueva`;
  await writeFile(temporary, JSON.stringify({ salt, hash: await hashOf(text, salt), secret }), { mode: 0o600 });
  await rename(temporary, FILE);
  return secret;
}

const sign = (expires: string, secret: string) => createHmac("sha256", secret).update(expires).digest("hex");

async function openSession(secret: string): Promise<void> {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  // Sin "secure": la aplicación se usa por http en la red local.
  (await cookies()).set(COOKIE, `${expires}.${sign(expires, secret)}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

/** Sin contraseña configurada nadie es administrador. */
export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  const stored = await load();
  if (!stored) return false;
  const [expires, signature] = token.split(".");
  return !!signature && same(signature, sign(expires, stored.secret)) && Number(expires) > Date.now();
}

/** Para páginas: envía a la pantalla de entrada si no hay sesión. */
export async function requireAdmin(returnTo: string): Promise<void> {
  if (!(await isAdmin())) redirect(`/entrar?volver=${encodeURIComponent(returnTo)}`);
}

/** Devuelve un mensaje de error, o null si la sesión quedó abierta. */
export async function logIn(password: string): Promise<string | null> {
  const stored = await load();
  if (!stored) return NO_PASSWORD;
  const error = await verify(password, stored, "La contraseña no es correcta.");
  if (!error) await openSession(stored.secret);
  return error;
}

/** Exige la contraseña actual. Este dispositivo conserva la sesión; los demás la pierden. */
export async function changePassword(password: string, next: string): Promise<string | null> {
  const stored = await load();
  if (!stored) return NO_PASSWORD;
  const text = clean(next);
  if (text.length < MIN_LENGTH || text.length > MAX_LENGTH) {
    return `La clave nueva debe tener entre ${MIN_LENGTH} y ${MAX_LENGTH} caracteres.`;
  }
  const error = await verify(password, stored, "La contraseña actual del administrador no es correcta.");
  if (error) return error;
  await openSession(await store(text));
  return null;
}

export async function logOut(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

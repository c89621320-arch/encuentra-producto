import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAdmin } from "./auth";
import { prisma } from "./db";

const COOKIE = "catalogo_acceso";
const YEAR_SECONDS = 365 * 24 * 60 * 60;
const MAX_PENDING = 50;

export const STATUSES = ["pending", "approved", "rejected"] as const;
export type Status = (typeof STATUSES)[number];
export type Device = { id: number; name: string; code: string; status: Status };

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Código corto que ven la persona y el administrador, para confirmar que es el mismo dispositivo. */
const codeOf = (tokenHash: string) => String(parseInt(tokenHash.slice(0, 10), 16) % 10_000).padStart(4, "0");

const toDevice = (r: { id: number; name: string; tokenHash: string; status: string }): Device => ({
  id: r.id,
  name: r.name,
  code: codeOf(r.tokenHash),
  // "manager" existió en una versión anterior: ahora equivale a aprobado.
  status: r.status === "manager" ? "approved" : (r.status as Status),
});

export async function myAccess(): Promise<Device | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = await prisma.access.findUnique({ where: { tokenHash: hash(token) } });
  return row && toDevice(row);
}

/** El administrador y los dispositivos aprobados pueden ver el catálogo. */
export async function canView(): Promise<boolean> {
  return (await isAdmin()) || (await myAccess())?.status === "approved";
}

export async function requireViewer(returnTo: string): Promise<void> {
  if (!(await canView())) redirect(returnTo === "/" ? "/acceso" : `/acceso?volver=${encodeURIComponent(returnTo)}`);
}

async function registerDevice(name: string, status: Status): Promise<Device> {
  const token = randomBytes(32).toString("hex");
  const row = await prisma.access.create({ data: { name, status, tokenHash: hash(token) } });
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: YEAR_SECONDS });
  return toDevice(row);
}

/**
 * Al cerrar sesión, el dispositivo del administrador queda aprobado solo para ver, y así
 * llega al catálogo. Aparece en el panel, donde se puede bloquear. Un bloqueo previo se respeta.
 */
export async function keepViewingAfterLogOut(): Promise<void> {
  if (!(await isAdmin())) return;
  const device = await myAccess();
  if (!device) await registerDevice("Administrador", "approved");
  else if (device.status === "pending") await prisma.access.updateMany({ where: { id: device.id }, data: { status: "approved" } });
}

/** Registra la solicitud de este dispositivo. Devuelve un mensaje si no se puede. */
export async function requestAccess(rawName: string): Promise<Device | string> {
  const existing = await myAccess();
  if (existing) return existing;
  const name = rawName.replace(/\s+/g, " ").trim();
  if (name.length < 2) return "Escribe tu nombre.";
  if (name.length > 60) return "El nombre es demasiado largo (máximo 60 caracteres).";
  if ((await prisma.access.count({ where: { status: "pending" } })) >= MAX_PENDING) {
    return "Hay demasiadas solicitudes en espera. Avisa al administrador.";
  }
  return registerDevice(name, "pending");
}

export async function listDevices(): Promise<Device[]> {
  return (await prisma.access.findMany({ orderBy: { id: "desc" } })).map(toDevice);
}

export const countPending = () => prisma.access.count({ where: { status: "pending" } });

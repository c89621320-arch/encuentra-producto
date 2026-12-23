// Instala lo que falte, abre la aplicación y muestra la dirección para el teléfono.
// Solo usa módulos de Node: se ejecuta antes de instalar las dependencias.
import { spawn, spawnSync } from "node:child_process";
import dgram from "node:dgram";
import { existsSync, mkdirSync, openSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { hayClave, pedirClave } from "./clave.mjs";
import { DETALLE, REGISTRO, anotarError, preparar } from "./preparar.mjs";

const root = path.join(import.meta.dirname, "..");
const at = (...p) => path.join(root, ...p);
const openBrowser = !process.argv.includes("--sin-navegador");

const read = (file) => (existsSync(file) ? readFileSync(file, "utf8").trim() : "");
const mtime = (file) => (existsSync(file) ? statSync(file).mtimeMs : 0);

function newest(target) {
  if (!existsSync(target)) return 0;
  const s = statSync(target);
  if (!s.isDirectory()) return s.mtimeMs;
  return Math.max(0, ...readdirSync(target).map((f) => newest(path.join(target, f))));
}

async function isOurApp(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/estado`, { signal: AbortSignal.timeout(1500) });
    return (await res.json()).app === "catalogo-productos";
  } catch {
    return false;
  }
}

const canListen = (port, host) =>
  new Promise((resolve) => {
    const s = net.createServer();
    s.once("error", () => resolve(false));
    s.listen({ port, host, exclusive: true }, () => s.close(() => resolve(true)));
  });

const answers = (port, host) =>
  new Promise((resolve) => {
    const s = net.connect({ port, host, timeout: 1000 });
    const done = (v) => {
      s.destroy();
      resolve(v);
    };
    s.once("connect", () => done(true));
    s.once("timeout", () => done(false));
    s.once("error", () => done(false));
  });

/**
 * Windows permite que dos programas compartan un puerto, uno en IPv4 y otro en IPv6, y
 * entonces "localhost" abre el equivocado. Por eso también se revisa si alguien responde.
 */
async function isFree(port) {
  if ((await answers(port, "127.0.0.1")) || (await answers(port, "::1"))) return false;
  return canListen(port, "0.0.0.0");
}

/** Dirección de la red que usa esta computadora para salir. No envía ningún dato. */
const mainAddress = () =>
  new Promise((resolve) => {
    const s = dgram.createSocket("udp4");
    const done = (v) => {
      s.close();
      resolve(v);
    };
    s.once("error", () => done(null));
    s.connect(53, "8.8.8.8", () => done(s.address().address));
  });

async function phoneAddresses() {
  const virtual = /vethernet|virtual|vmware|vbox|wsl|docker|loopback|bluetooth|tailscale|vpn/i;
  const all = Object.entries(os.networkInterfaces()).flatMap(([name, list]) =>
    list
      .filter((a) => a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254."))
      .map((a) => ({ name, address: a.address })),
  );
  const main = await mainAddress();
  const real = all.filter((a) => !virtual.test(a.name));
  const list = (real.length ? real : all).map((a) => a.address);
  return list.sort((a, b) => Number(b === main) - Number(a === main));
}

async function announce(port) {
  const addresses = await phoneAddresses();
  const line = "=".repeat(62);
  console.log(`\n${line}\n  CATÁLOGO LISTO\n`);
  console.log(`  En esta computadora:  http://localhost:${port}`);
  if (addresses.length) {
    console.log(`  En el teléfono:       http://${addresses[0]}:${port}`);
    for (const a of addresses.slice(1)) console.log(`     o también:         http://${a}:${port}`);
    console.log("\n  El teléfono debe estar en la misma red Wi-Fi.");
    console.log("  Si Windows pregunta por el firewall, elige \"Permitir acceso\".");
  } else console.log("  Para usar el teléfono, conecta esta computadora al Wi-Fi.");
  console.log(line);
  if (openBrowser) {
    const url = `http://localhost:${port}`;
    if (process.platform === "win32") spawn("cmd", ["/c", "start", "", url], { stdio: "ignore", detached: true }).unref();
    else spawn(process.platform === "darwin" ? "open" : "xdg-open", [url], { stdio: "ignore", detached: true }).on("error", () => {});
  }
}

function run(label, command, args, options = {}) {
  console.log(label);
  const r = spawnSync(command, args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options });
  if (r.status !== 0) {
    anotarError(`${label}\n${r.stdout ?? ""}\n${r.stderr ?? ""}\n${r.error ?? ""}`);
    throw new Error(`Falló este paso: ${label}\n${DETALLE}`);
  }
}

async function main() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 20 || (major === 20 && minor < 11)) {
    throw new Error(`Tu versión de Node.js (${process.versions.node}) es antigua. Instala la versión LTS desde https://nodejs.org`);
  }

  if (!hayClave() && process.stdin.isTTY) {
    console.log("Crea una contraseña para administrar los productos.");
    console.log("Con ella administras los productos y apruebas quién puede entrar.");
    await pedirClave();
  }

  // Si ya está abierta, solo se muestra de nuevo.
  const lastPort = Number(read(at("data", ".puerto")));
  if (lastPort && (await isOurApp(lastPort))) {
    console.log("La aplicación ya estaba abierta.");
    return announce(lastPort);
  }

  if (mtime(at("package-lock.json")) > mtime(at("node_modules", ".instalado"))) {
    run("Instalando componentes. La primera vez puede tardar unos minutos...", "npm install --no-audit --no-fund", [], { shell: true });
    writeFileSync(at("node_modules", ".instalado"), "");
  }

  console.log("Preparando la base de datos...");
  preparar();
  const sampleMark = at("data", ".muestra-cargada");
  if (!existsSync(sampleMark)) {
    run("Cargando productos de muestra...", process.execPath, [at("prisma", "seed.mjs")]);
    writeFileSync(sampleMark, "");
  }

  const next = at("node_modules", "next", "dist", "bin", "next");
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NODE_ENV: "production" };
  const sources = ["src", "public", "prisma", "package-lock.json", "next.config.mjs", "postcss.config.mjs", "tsconfig.json"];
  if (Math.max(...sources.map((s) => newest(at(s)))) > mtime(at(".next", "BUILD_ID"))) {
    run("Preparando la aplicación. Puede tardar un minuto...", process.execPath, [next, "build"], { env });
  }

  let port = 3000;
  while (port < 3100 && !(await isFree(port))) port++;
  if (port === 3100) throw new Error("No se encontró un puerto libre entre 3000 y 3099.");

  const server = spawn(process.execPath, [next, "start", "-H", "0.0.0.0", "-p", String(port)], {
    cwd: root,
    env,
    stdio: ["ignore", "ignore", openSync(REGISTRO, "a")],
  });
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => server.kill());
  let closed = false;
  server.on("exit", (code) => {
    closed = true;
    process.exitCode = code ?? 0;
    console.log("La aplicación se cerró.");
  });
  for (let i = 0; i < 240 && !closed; i++) {
    if (await isOurApp(port)) {
      mkdirSync(at("data"), { recursive: true });
      writeFileSync(at("data", ".puerto"), String(port));
      await announce(port);
      console.log("\n  No cierres esta ventana mientras uses el catálogo.");
      console.log("  Para apagarlo, cierra esta ventana.\n");
      return;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!closed) server.kill();
  throw new Error(`La aplicación no pudo iniciar.\n${DETALLE}`);
}

main().catch((e) => {
  console.error(`\nERROR: ${e.message}`);
  process.exitCode = 1;
});

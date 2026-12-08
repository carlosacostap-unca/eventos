import { spawn } from "node:child_process";
import { loadEnvConfig } from "@next/env";
import type PocketBase from "pocketbase";
import { createServicePocketBase } from "../lib/pocketbase/client";
import { runCertificateSchedule } from "../lib/services/scheduled-certificates";

// Next y el generador de PDF tienen procesos y bucles de eventos independientes.
loadEnvConfig(process.cwd());
const web = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", ...process.argv.slice(2)], { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => web.kill(signal));
web.once("exit", (code, signal) => process.exit(code ?? (signal === "SIGTERM" || signal === "SIGINT" ? 0 : 1)));
web.once("error", (error) => { console.error(error.message); process.exit(1); });

let client: PocketBase | undefined;
let previousPoll = Date.now();
const lastSlots = new Map<string, number>();
async function poll() {
  const now = Date.now();
  try {
    if (!client?.authStore.isValid) client = await createServicePocketBase();
    await runCertificateSchedule(client, lastSlots, now, previousPoll);
    previousPoll = now;
  } catch {
    client = undefined;
    console.error("No se pudo consultar la programación de certificados. Se reintentará en 15 segundos.");
  }
  setTimeout(poll, 15_000);
}
void poll();

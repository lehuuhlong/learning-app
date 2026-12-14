import { existsSync } from "node:fs";

/** Loads .env.local then .env (Node's built-in loader), without overriding real env vars. */
export function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Thiếu biến môi trường ${name} (xem .env.example).`);
    process.exit(1);
  }
  return value;
}

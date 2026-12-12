import {randomBytes, scrypt, timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";

const derive = promisify(scrypt);
const format = /^([a-f0-9]{32}):([a-f0-9]{128})$/;

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64) as Buffer;
  return `${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, hash?: string) {
  const match = hash?.match(format);
  const key = await derive(password, match?.[1] ?? "0".repeat(32), 64) as Buffer;
  const expected = Buffer.from(match?.[2] ?? "0".repeat(128), "hex");
  return timingSafeEqual(key, expected) && Boolean(match);
}

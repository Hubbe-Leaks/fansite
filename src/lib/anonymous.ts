import "server-only";
import { createHmac, randomInt } from "node:crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_PATTERN = /^HL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

export const ANONYMOUS_DAILY_LIMIT = 5;
export const ANONYMOUS_HOURLY_SITE_LIMIT = 40;

function secret(name: "TRACKING_CODE_SECRET" | "DEVICE_HASH_SALT"): string {
    const value = process.env[name];
    if (!value || value.length < 32) {
        throw new Error(`${name} não configurado (mínimo de 32 caracteres).`);
    }
    return value;
}

/** Código de acompanhamento, ex.: HL-7Q2K-M9XD. randomInt é criptográfico e sem viés. */
export function createTrackingCode(): string {
    const pick = () => Array.from({ length: 4 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
    return `HL-${pick()}-${pick()}`;
}

/** Normaliza o que a pessoa digitou (minúsculas, espaços, sem hífen do meio). Devolve null se não for um código. */
export function normalizeTrackingCode(input: string): string | null {
    const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const body = compact.length === 10 && compact.startsWith("HL") ? compact.slice(2) : compact;
    if (body.length !== 8) {
        return null;
    }
    const code = `HL-${body.slice(0, 4)}-${body.slice(4)}`;
    return CODE_PATTERN.test(code) ? code : null;
}

/**
 * O banco guarda só o HMAC do código, com um segredo que fica fora do banco.
 * Se o banco vazar, não dá para testar códigos "por força bruta" sem o segredo.
 */
export function hashTrackingCode(code: string): string {
    return createHmac("sha256", secret("TRACKING_CODE_SECRET")).update(code).digest("hex");
}

/** "Dispositivo" do dia: HMAC do token aleatório do navegador + dia. Muda todo dia e não identifica ninguém. */
export function deviceHash(deviceToken: string): string {
    const day = new Date().toISOString().slice(0, 10);
    return createHmac("sha256", secret("DEVICE_HASH_SALT")).update(`${deviceToken}:${day}`).digest("hex");
}

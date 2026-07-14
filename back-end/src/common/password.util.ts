import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

/**
 * Hash de contraseña con scrypt (sin dependencias externas).
 * Formato almacenado: "<salt hex>:<hash hex>".
 */
export function hashPassword(plano: string): string {
  const salt = randomBytes(16).toString('hex');
  const derivado = scryptSync(plano, salt, 64).toString('hex');
  return `${salt}:${derivado}`;
}

/** Verifica una contraseña en texto plano contra el hash almacenado. */
export function verifyPassword(plano: string, almacenado: string): boolean {
  const [salt, hash] = almacenado.split(':');
  if (!salt || !hash) return false;
  const derivado = scryptSync(plano, salt, 64);
  const hashBuf = Buffer.from(hash, 'hex');
  if (hashBuf.length !== derivado.length) return false;
  return timingSafeEqual(hashBuf, derivado);
}

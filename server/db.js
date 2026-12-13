import 'dotenv/config';
import pg from 'pg';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const { Pool } = pg;
let poolInstance = globalThis.__sastaBazaarPgPool;

function getPool() {
  if (poolInstance) return poolInstance;
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be set before querying the database.');
  }

  const connectionString = process.env.DATABASE_URL.trim().replace(/^['"]|['"]$/g, '');
  const sslEnabled = process.env.DATABASE_SSL === 'true';
  const sslCaPath = process.env.DATABASE_SSL_CA;
  const sslCaBase64 = process.env.DATABASE_SSL_CA_BASE64;
  const requestedPoolMax = Number(process.env.PG_POOL_MAX || '3');
  if (!Number.isInteger(requestedPoolMax) || requestedPoolMax < 1) {
    throw new Error('PG_POOL_MAX must be a positive integer; the configured value is capped at 3.');
  }
  if (sslEnabled && !sslCaPath && !sslCaBase64) {
    throw new Error('Set DATABASE_SSL_CA to a local Supabase root CA certificate path or DATABASE_SSL_CA_BASE64 to its base64 contents when DATABASE_SSL=true.');
  }

  let ssl;
  if (sslEnabled) {
    let ca;
    if (sslCaBase64) {
      ca = Buffer.from(sslCaBase64, 'base64').toString('utf8');
      if (!ca.includes('BEGIN CERTIFICATE')) throw new Error('DATABASE_SSL_CA_BASE64 does not contain a valid PEM certificate.');
    } else {
      const absoluteCaPath = resolve(process.cwd(), sslCaPath);
      try {
        ca = readFileSync(absoluteCaPath, 'utf8');
      } catch (error) {
        throw new Error(`Could not read DATABASE_SSL_CA at ${absoluteCaPath}: ${error.message}`);
      }
    }
    ssl = { ca, rejectUnauthorized: true };
  }

  poolInstance = new Pool({
    connectionString,
    ssl,
    max: Math.min(requestedPoolMax, 3),
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000
  });
  globalThis.__sastaBazaarPgPool = poolInstance;
  return poolInstance;
}

export const pool = new Proxy({}, {
  get(_target, property) {
    const value = getPool()[property];
    return typeof value === 'function' ? value.bind(getPool()) : value;
  }
});

export const query = (text, values) => getPool().query(text, values);

export async function inTransaction(callback) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

const safeLevels = new Set(['info', 'warn', 'error']);

export function log(level, event, details = {}) {
  if (!safeLevels.has(level)) throw new TypeError('Unsupported log level');
  const entry = { event: String(event).slice(0, 80) };
  if (details.dependency === 'database' || details.dependency === 'redis') {
    entry.dependency = details.dependency;
  }
  if (details.error?.code && /^[A-Z0-9_-]{1,32}$/i.test(String(details.error.code))) {
    entry.errorCode = String(details.error.code);
  }
  console[level](JSON.stringify(entry));
}

export const logger = {
  info: (event, details) => log('info', event, details),
  warn: (event, details) => log('warn', event, details),
  error: (event, details) => log('error', event, details)
};

export function getHealthStatus(checks) {
  const healthy = checks.database === 'ok' && checks.redis === 'ok';
  return {
    status: healthy ? 'ok' : 'degraded',
    checks: { database: checks.database, redis: checks.redis }
  };
}

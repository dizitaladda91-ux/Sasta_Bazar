export function upstashHttpError(status) {
  if (status === 401 || status === 403) {
    return new Error(`Upstash HTTP ${status}: authentication or command permission denied; verify the REST URL and read/write token belong to the same database.`);
  }
  return new Error(`Upstash HTTP ${status}`);
}

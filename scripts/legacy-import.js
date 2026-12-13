export function shouldImportLegacyData(env = process.env) {
  return env.NODE_ENV !== 'production' || env.ALLOW_LEGACY_IMPORT === 'true';
}

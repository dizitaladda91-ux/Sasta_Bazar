import { z } from 'zod';

const productionSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  TWO_FACTOR_ENCRYPTION_KEY: z.string().min(32),
  STRIPE_SECRET_KEY: z.string().regex(/^(sk|rk)_(test|live)_\S+$/),
  STRIPE_WEBHOOK_SECRET: z.string().regex(/^whsec_\S+$/),
  STRIPE_PUBLISHABLE_KEY: z.string().regex(/^pk_(test|live)_\S+$/).optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().regex(/^pk_(test|live)_\S+$/).optional(),
  NEXT_PUBLIC_SITE_URL: z.string().url().refine((value) => value.startsWith('https://')),
  ALLOWED_ORIGINS: z.string().min(1),
  CRON_SECRET: z.string().min(32),
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  REDIS_URL: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional()
}).superRefine((env, ctx) => {
  if (!env.STRIPE_PUBLISHABLE_KEY && !env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
    ctx.addIssue({ code: 'custom', path: ['NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY'], message: 'A publishable Stripe key is required.' });
  }
  const restRedisConfigured = Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);
  if (!restRedisConfigured && !env.REDIS_URL) {
    ctx.addIssue({ code: 'custom', path: ['UPSTASH_REDIS_REST_URL'], message: 'Configure Upstash Redis REST or REDIS_URL.' });
  }
  if (Boolean(env.UPSTASH_REDIS_REST_URL) !== Boolean(env.UPSTASH_REDIS_REST_TOKEN)) {
    ctx.addIssue({ code: 'custom', path: ['UPSTASH_REDIS_REST_TOKEN'], message: 'Set both Upstash REST URL and token.' });
  }
  if (!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS)) {
    ctx.addIssue({ code: 'custom', path: ['SMTP_HOST'], message: 'Configure a complete SMTP provider.' });
  }
  const origins = env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean);
  if (!origins.length || origins.some((origin) => {
    try { return new URL(origin).origin !== origin; } catch { return true; }
  })) {
    ctx.addIssue({ code: 'custom', path: ['ALLOWED_ORIGINS'], message: 'Use a comma-separated list of valid origins.' });
  }
});

export function validateProductionEnvironment(env = process.env) {
  const normalizedEnv = { ...env };
  for (const [name, value] of Object.entries(normalizedEnv)) {
    if (typeof value === 'string') normalizedEnv[name] = value.trim();
  }
  const parsed = productionSchema.safeParse(normalizedEnv);
  if (!parsed.success) {
    const missingOrInvalid = [...new Set(parsed.error.issues.map((issue) => {
      const name = issue.path[0];
      if (!name) return null;
      if (name === 'STRIPE_SECRET_KEY') {
        return normalizedEnv.STRIPE_SECRET_KEY
          ? 'STRIPE_SECRET_KEY (invalid format; expected sk_test_, sk_live_, rk_test_, or rk_live_ key)'
          : 'STRIPE_SECRET_KEY (missing)';
      }
      return name;
    }).filter(Boolean))];
    throw new Error(`Production environment is incomplete or invalid: ${missingOrInvalid.join(', ')}`);
  }
  return parsed.data;
}

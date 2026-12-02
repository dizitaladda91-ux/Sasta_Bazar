import { query } from '../db.js';

export async function recordAdminAudit({
  adminId = null,
  action,
  targetType = '',
  targetId = '',
  details = {},
  ip = ''
}) {
  if (!action) return;
  await query(
    `INSERT INTO admin_audit_logs (admin_id, action, target_type, target_id, details_json, ip)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
    [
      adminId || null,
      String(action),
      String(targetType || ''),
      String(targetId || ''),
      JSON.stringify(details || {}),
      String(ip || '')
    ]
  ).catch((err) => {
    console.warn('[audit:warn] Failed to persist admin audit log:', err.message);
  });
}

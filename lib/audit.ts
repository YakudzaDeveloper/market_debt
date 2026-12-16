import { sql } from "./db";

export async function audit(shopId: number | null, userId: number | null, action: string, entity: string, entityId: number | null, details: any = null) {
  await sql`insert into audit_log (shop_id, user_id, action, entity, entity_id, details)
    values (${shopId}, ${userId}, ${action}, ${entity}, ${entityId}, ${details ? sql.json(details) : null})`;
  if (shopId) await sql`update shops set last_active_at = now() where id = ${shopId}`;
}

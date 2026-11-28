import { verifyPassword } from "@/lib/auth";
import { getSqliteDb, toPlainRow } from "@/lib/db/sqlite";
import type { AdminRole, AdminUser } from "@/types/database";

interface RawAdminRow {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  password_hash: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: number;
  created_at: string;
}

function mapAdmin(row: RawAdminRow): AdminUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    phone: row.phone,
    avatar_url: row.avatar_url,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
  };
}

export function authenticateAdmin(email: string, password: string): AdminUser | null {
  const db = getSqliteDb();
  const row = toPlainRow<RawAdminRow>(
    db
      .prepare("SELECT * FROM admin_users WHERE LOWER(email) = LOWER(?) AND is_active = 1")
      .get(email.trim())
  );
  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) {
    return null;
  }
  return mapAdmin(row);
}

export function getAdminById(id: string): AdminUser | null {
  const db = getSqliteDb();
  const row = toPlainRow<RawAdminRow>(
    db.prepare("SELECT * FROM admin_users WHERE id = ?").get(id)
  );
  return row ? mapAdmin(row) : null;
}

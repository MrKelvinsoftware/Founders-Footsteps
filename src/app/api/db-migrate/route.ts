/**
 * /api/db-migrate  — admin-only schema migration helper.
 *
 * This route creates any tables that are defined in the schema but don't yet
 * exist in the database (additive only — it never drops or alters columns).
 * Run it once after deploying new schema changes by calling:
 *
 *   GET https://your-site.vercel.app/api/db-migrate
 *   (Must be authenticated as admin first)
 *
 * IMPORTANT: This is a safe, additive migration only. It runs CREATE TABLE IF
 * NOT EXISTS for each new table. It does NOT drop columns, rename tables, or
 * perform destructive changes.
 */
import { db } from "@/db";
import { requireAdmin } from "@/lib/session";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const migrations: string[] = [];
  const errors: string[] = [];

  async function run(label: string, query: string) {
    try {
      await db.execute(sql.raw(query));
      migrations.push(`✓ ${label}`);
    } catch (e) {
      errors.push(`✗ ${label}: ${e instanceof Error ? e.message : "error"}`);
    }
  }

  // ── New tables added in schema expansion ────────────────────────────────

  await run("payments table", `
    CREATE TABLE IF NOT EXISTS payments (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE,
      reference TEXT NOT NULL UNIQUE,
      provider TEXT NOT NULL DEFAULT 'paystack',
      amount NUMERIC(12,2) NOT NULL,
      currency TEXT NOT NULL DEFAULT 'GHS',
      status TEXT NOT NULL DEFAULT 'pending',
      gateway_response JSONB,
      verified_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await run("quotations table", `
    CREATE TABLE IF NOT EXISTS quotations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      reference TEXT NOT NULL UNIQUE,
      inquiry_id UUID,
      submission_id UUID REFERENCES submissions(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      description TEXT,
      items JSONB,
      subtotal NUMERIC(12,2),
      labor_cost NUMERIC(12,2),
      tax NUMERIC(12,2),
      discount NUMERIC(12,2),
      total NUMERIC(12,2) NOT NULL,
      currency TEXT NOT NULL DEFAULT 'GHS',
      valid_until TIMESTAMPTZ,
      status TEXT NOT NULL DEFAULT 'draft',
      terms TEXT,
      notes TEXT,
      customer_email TEXT,
      customer_name TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await run("project_inquiries table", `
    CREATE TABLE IF NOT EXISTS project_inquiries (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      reference TEXT NOT NULL UNIQUE,
      user_id UUID REFERENCES users(id) ON DELETE SET NULL,
      category TEXT NOT NULL,
      title TEXT,
      description TEXT NOT NULL,
      requirements JSONB,
      deliverables TEXT,
      budget_min NUMERIC(12,2),
      budget_max NUMERIC(12,2),
      currency TEXT NOT NULL DEFAULT 'GHS',
      expected_timeline TEXT,
      status TEXT NOT NULL DEFAULT 'new',
      assigned_to TEXT,
      priority TEXT NOT NULL DEFAULT 'normal',
      notes TEXT,
      quotation_id UUID,
      first_name TEXT,
      last_name TEXT,
      email TEXT,
      phone TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await run("vehicles table", `
    CREATE TABLE IF NOT EXISTS vehicles (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      type TEXT NOT NULL DEFAULT 'sale',
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER,
      trim TEXT,
      condition TEXT,
      mileage INTEGER,
      fuel_type TEXT,
      transmission TEXT,
      engine_capacity TEXT,
      color TEXT,
      vin TEXT,
      location TEXT,
      price NUMERIC(12,2) NOT NULL,
      description TEXT,
      specifications JSONB,
      images JSONB,
      features JSONB,
      availability TEXT NOT NULL DEFAULT 'available',
      is_active BOOLEAN NOT NULL DEFAULT true,
      metadata JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await run("vehicle_inquiries table", `
    CREATE TABLE IF NOT EXISTS vehicle_inquiries (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      vehicle_id UUID,
      user_id UUID REFERENCES users(id) ON DELETE SET NULL,
      type TEXT NOT NULL DEFAULT 'inquiry',
      message TEXT,
      preferred_date TIMESTAMPTZ,
      status TEXT NOT NULL DEFAULT 'pending',
      first_name TEXT,
      last_name TEXT,
      email TEXT,
      phone TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await run("support_conversations table", `
    CREATE TABLE IF NOT EXISTS support_conversations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      reference TEXT NOT NULL UNIQUE,
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      subject TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      priority TEXT NOT NULL DEFAULT 'normal',
      status TEXT NOT NULL DEFAULT 'new',
      assigned_to TEXT,
      first_name TEXT,
      last_name TEXT,
      email TEXT,
      phone TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await run("support_messages table", `
    CREATE TABLE IF NOT EXISTS support_messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      conversation_id UUID NOT NULL REFERENCES support_conversations(id) ON DELETE CASCADE,
      sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
      sender_role TEXT NOT NULL DEFAULT 'customer',
      message TEXT NOT NULL,
      attachments JSONB,
      is_internal BOOLEAN NOT NULL DEFAULT false,
      read_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  await run("audit_logs table", `
    CREATE TABLE IF NOT EXISTS audit_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      admin_id UUID REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details JSONB,
      ip_address TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  // ── Indexes ──────────────────────────────────────────────────────────────

  await run("payments indexes", `
    CREATE INDEX IF NOT EXISTS payments_submission_idx ON payments(submission_id);
    CREATE INDEX IF NOT EXISTS payments_status_idx ON payments(status);
  `);

  await run("project_inquiries indexes", `
    CREATE INDEX IF NOT EXISTS project_inquiries_category_idx ON project_inquiries(category);
    CREATE INDEX IF NOT EXISTS project_inquiries_status_idx ON project_inquiries(status);
    CREATE INDEX IF NOT EXISTS project_inquiries_email_idx ON project_inquiries(email);
  `);

  await run("vehicles indexes", `
    CREATE INDEX IF NOT EXISTS vehicles_type_idx ON vehicles(type);
    CREATE INDEX IF NOT EXISTS vehicles_active_idx ON vehicles(is_active);
  `);

  await run("support indexes", `
    CREATE INDEX IF NOT EXISTS support_conv_status_idx ON support_conversations(status);
    CREATE INDEX IF NOT EXISTS support_msg_conv_idx ON support_messages(conversation_id);
    CREATE INDEX IF NOT EXISTS audit_entity_idx ON audit_logs(entity_type, entity_id);
  `);

  return Response.json({
    ok: errors.length === 0,
    migrations,
    errors,
    summary: `${migrations.length} succeeded, ${errors.length} failed`,
  });
}

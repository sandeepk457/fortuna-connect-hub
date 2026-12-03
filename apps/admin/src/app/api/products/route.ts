import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { getCurrentUser } from "@/lib/auth";
import { getPool, query } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view the product catalogue." }, { status: 401 });
  try {
    const result = await query<{
      id: string; sku: string; name: string; brand: string | null; category: string | null;
      barcode: string | null; track_serial: boolean; selling_price: string; tax_rate: string;
      status: string; created_at: Date;
    }>(
      `SELECT id, sku, name, brand, category, barcode, track_serial, selling_price, tax_rate, status, created_at
       FROM products WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 500`, [user.tenantId],
    );
    return NextResponse.json({ products: result.rows });
  } catch (error) {
    console.error("Product list error:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Cannot read product catalogue. Apply the database migration and check the database connection." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to create a product." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Please provide a valid product form." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Please provide a valid product form." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const sku = typeof input.sku === "string" ? input.sku.trim().toUpperCase() : "";
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const brand = typeof input.brand === "string" ? input.brand.trim() || null : null;
  const category = typeof input.category === "string" ? input.category.trim() || null : null;
  const barcode = typeof input.barcode === "string" ? input.barcode.trim() || null : null;
  const sellingPrice = typeof input.sellingPrice === "string" || typeof input.sellingPrice === "number" ? Number(input.sellingPrice) : NaN;
  const taxRate = typeof input.taxRate === "string" || typeof input.taxRate === "number" ? Number(input.taxRate) : 18;
  const trackSerial = input.trackSerial === true;
  if (!sku || sku.length > 64 || !name || name.length > 200) return NextResponse.json({ error: "SKU and product name are required. SKU must be 64 characters or fewer." }, { status: 400 });
  if (!Number.isFinite(sellingPrice) || sellingPrice < 0 || !Number.isFinite(taxRate) || ![0, 5, 12, 18, 28].includes(taxRate)) return NextResponse.json({ error: "Enter a valid selling price and a supported tax rate." }, { status: 400 });
  let client: PoolClient | undefined;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");
    const result = await client.query<{ id: string }>(
      `INSERT INTO products (tenant_id, sku, name, brand, category, barcode, track_serial, selling_price, tax_rate, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [user.tenantId, sku, name, brand, category, barcode, trackSerial, sellingPrice, taxRate, user.id],
    );
    await client.query(
      `INSERT INTO audit_logs (tenant_id, store_id, actor_user_id, action_key, entity_type, entity_id, summary)
       VALUES ($1,$2,$3,'product.create','product',$4,$5)`,
      [user.tenantId, user.storeId, user.id, result.rows[0].id, `Created product ${sku}`],
    );
    await client.query("COMMIT");
    return NextResponse.json({ ok: true, id: result.rows[0].id }, { status: 201 });
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => undefined);
    const errorCode = (error as { code?: string })?.code;
    if (errorCode === "23505") return NextResponse.json({ error: "This SKU or barcode is already in use in this tenant." }, { status: 409 });
    console.error("Product create error:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Could not save product. Check the database migration and input values." }, { status: 503 });
  } finally {
    client?.release();
  }
}

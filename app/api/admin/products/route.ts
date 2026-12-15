import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from "@/lib/admin-auth";
import { deleteCatalogProduct, getAdminProducts, hasProductDatabase, importLegacyCatalog, saveCatalogProduct, validateProduct } from "@/lib/products-db";

function isAdmin(request: NextRequest) {
  return isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
}

function unavailable(error: unknown) {
  console.error("Admin product catalog request failed:", error instanceof Error ? error.message : "Unknown database error");
  return NextResponse.json({ error: "Could not reach the product database. Check MONGODB_URI in your server environment." }, { status: 503 });
}

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ error: "Sign in to manage products." }, { status: 401 });
  try {
    return NextResponse.json(await getAdminProducts(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return unavailable(error); }
}

export async function POST(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ error: "Sign in to manage products." }, { status: 401 });
  if (!hasProductDatabase()) return NextResponse.json({ error: "The shared product database is not connected yet. Add MONGODB_URI in Netlify and redeploy." }, { status: 503 });
  let body: { action?: string; raw?: string | null; product?: unknown };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid product request." }, { status: 400 }); }

  try {
    if (body.action === "import-legacy") {
      if (body.raw !== null && body.raw !== undefined && (typeof body.raw !== "string" || body.raw.length > 12_000_000)) {
        return NextResponse.json({ error: "Saved browser catalog is too large to import." }, { status: 400 });
      }
      await importLegacyCatalog(typeof body.raw === "string" ? body.raw : null);
      return NextResponse.json({ ok: true });
    }

    const product = validateProduct(body.product);
    if (!product) return NextResponse.json({ error: "Check the product details and uploaded image, then try again." }, { status: 400 });
    await saveCatalogProduct(product);
    return NextResponse.json({ ok: true, product });
  } catch (error) { return unavailable(error); }
}

export async function DELETE(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ error: "Sign in to manage products." }, { status: 401 });
  if (!hasProductDatabase()) return NextResponse.json({ error: "The shared product database is not connected yet. Add MONGODB_URI in Netlify and redeploy." }, { status: 503 });
  let body: { id?: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Choose a product to delete." }, { status: 400 }); }
  if (typeof body.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(body.id)) return NextResponse.json({ error: "Choose a valid product." }, { status: 400 });
  try {
    await deleteCatalogProduct(body.id);
    return NextResponse.json({ ok: true });
  } catch (error) { return unavailable(error); }
}

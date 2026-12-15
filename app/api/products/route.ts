import { connection, NextResponse } from "next/server";
import { starterProducts } from "@/components/data";
import { getProducts, hasProductDatabase, productImageUrl } from "@/lib/products-db";

export async function GET() {
  await connection();
  try {
    const products = await getProducts();
    return NextResponse.json({
      products: products.map(product => ({ ...product, image: productImageUrl(product) })),
      databaseConfigured: hasProductDatabase(),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public product catalog could not be loaded:", error instanceof Error ? error.message : "Unknown database error");
    return NextResponse.json({ products: starterProducts, databaseConfigured: true, error: "The product catalog is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

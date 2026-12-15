import { NextResponse } from "next/server";
import { getProduct } from "@/lib/products-db";

type Props = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Props) {
  const { id } = await params;
  try {
    const product = await getProduct(id);
    const match = product?.image.match(/^data:(image\/(?:webp|png|jpeg|gif));base64,([a-z\d+/=]+)$/i);
    if (!match) return new NextResponse("Image not found", { status: 404 });
    return new NextResponse(Buffer.from(match[2], "base64"), {
      headers: { "Content-Type": match[1], "Cache-Control": "public, max-age=60, s-maxage=60" },
    });
  } catch (error) {
    console.error("Product image could not be loaded:", error instanceof Error ? error.message : "Unknown database error");
    return new NextResponse("Image unavailable", { status: 503 });
  }
}

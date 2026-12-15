import type { Metadata } from "next";
import { formatPrice } from "@/components/data";
import ProductPage from "@/components/ProductPage";
import { getProduct, productImageUrl } from "@/lib/products-db";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Discover a fragrance · Scentboss" };
  const image = productImageUrl(product, process.env.URL || process.env.DEPLOY_PRIME_URL || "http://localhost:3000");
  return {
    title: `${product.name} by ${product.brand} · Scentboss`,
    description: `${product.description} ${product.notes}. ${product.size} — ${formatPrice(product.price)}.`,
    openGraph: { title: `${product.name} by ${product.brand}`, description: `${product.description} ${product.notes}. ${product.size} — ${formatPrice(product.price)}.`, images: [{ url: image, width: 1200, height: 1200, alt: `${product.name} perfume` }], type: "website" },
    twitter: { card: "summary_large_image", title: `${product.name} by ${product.brand}`, description: product.description, images: [image] },
  };
}
export default async function Page({ params }: Props) { const { slug } = await params; return <ProductPage slug={slug}/>; }

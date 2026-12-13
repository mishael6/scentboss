import type { Metadata } from "next";
import { formatPrice, starterProducts } from "@/components/data";
import ProductPage from "@/components/ProductPage";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = starterProducts.find(p => p.id === slug);
  if (!product) return { title: "Discover a fragrance · Scentboss" };
  return {
    title: `${product.name} by ${product.brand} · Scentboss`,
    description: `${product.description} ${product.notes}. ${product.size} — ${formatPrice(product.price)}.`,
    openGraph: { title: `${product.name} by ${product.brand}`, description: `${product.description} ${product.notes}. ${product.size} — ${formatPrice(product.price)}.`, images: [{ url: product.image, width: 1200, height: 1200, alt: `${product.name} perfume` }], type: "website" },
    twitter: { card: "summary_large_image", title: `${product.name} by ${product.brand}`, description: product.description, images: [product.image] },
  };
}
export default async function Page({ params }: Props) { const { slug } = await params; return <ProductPage slug={slug}/>; }

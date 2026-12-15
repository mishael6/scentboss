"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Share2, Sparkles } from "lucide-react";
import { formatPrice, normalizeWhatsAppNumber, Product, shopContact, starterProducts } from "./data";
import BrandLogo from "./BrandLogo";

export default function ProductPage({ slug }: { slug: string }) {
  const [product, setProduct] = useState<Product | undefined>(starterProducts.find(p => p.id === slug));
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    setProduct(starterProducts.find(item => item.id === slug));
    setCatalogLoaded(false);
    fetch("/api/products", { cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error("Product catalog unavailable");
      setProduct(data.products.find((item: Product) => item.id === slug));
    }).catch(() => setProduct(current => current || starterProducts.find(item => item.id === slug))).finally(() => setCatalogLoaded(true));
  }, [slug]);
  const order = () => { if (!product) return; const phone = normalizeWhatsAppNumber(localStorage.getItem("scentboss-whatsapp") || shopContact.whatsapp); const url = window.location.href; const text = `Hello Scent Boss, I’d love to order ${product.name} by ${product.brand} (${product.size}) for ${formatPrice(product.price)}.\n\n${product.description}\n${url}`; window.location.href = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`; };
  const share = async () => { if (!product) return; try { await navigator.share({ title: `${product.name} · Scentboss`, text: product.description, url: window.location.href }); } catch { /* dismissed */ } };
  if (!product && !catalogLoaded) return <main className="not-found"><BrandLogo/><h1>Finding your fragrance…</h1></main>;
  if (!product) return <main className="not-found"><BrandLogo/><h1>A scent waiting to be discovered.</h1><Link href="/" className="text-link"><ArrowLeft size={15}/> BACK TO THE SHOP</Link></main>;
  return <main><header className="site-header"><BrandLogo/><Link href="/fragrances" className="text-link"><ArrowLeft size={15}/> BACK TO THE COLLECTION</Link></header><div className="detail-page"><div className="detail-image"><img src={product.image} alt={`${product.name} perfume`}/></div><div className="detail-info"><div className="eyebrow dark"><span/> {product.category.toUpperCase()} · {product.size}</div><small>{product.brand}</small><h1>{product.name}</h1><div className="detail-price">{formatPrice(product.price)}</div><p>{product.description}</p><div className="detail-notes"><span>THE NOTES</span><strong>{product.notes}</strong></div><button className="gold-button" onClick={order}>ORDER VIA WHATSAPP <ArrowRight size={16}/></button><button className="detail-share" onClick={share}><Share2 size={16}/> SHARE THIS SCENT</button><div className="detail-perks"><Sparkles size={11} aria-hidden="true"/> AUTHENTIC, ALWAYS &nbsp;&nbsp;·&nbsp;&nbsp; DELIVERY DETAILS VIA WHATSAPP</div></div></div>{notice && <div className="toast"><Check size={16}/>{notice}</div>}<footer className="detail-footer"><span>© 2026 SCENTBOSS. WORN CLOSE, REMEMBERED ALWAYS.</span><Link href="/fragrances">THE COLLECTION <ArrowRight size={14}/></Link></footer></main>;
}

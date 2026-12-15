"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, MapPin, Search, Share2 } from "lucide-react";
import BrandLogo from "./BrandLogo";
import { formatPrice, normalizeWhatsAppNumber, Product, shopContact, starterProducts } from "./data";

const fragranceCategories = ["Woody", "Floral", "Fresh", "Oriental"];

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>(starterProducts);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    fetch("/api/products", { cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load the fragrance collection.");
      setProducts(data.products);
    }).catch(() => setNotice("The fragrance collection is temporarily unavailable."));
  }, []);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("scroll-motion-enabled");
    const nodes = document.querySelectorAll<HTMLElement>(".catalog-category, .catalog-product");
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("scroll-revealed"); observer.unobserve(entry.target); }
    }), { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });
    nodes.forEach(node => {
      node.setAttribute("data-scroll-reveal", "");
      if (node.classList.contains("catalog-product")) {
        const index = Array.from(node.parentElement?.children || []).indexOf(node);
        node.style.setProperty("--scroll-delay", `${(index % 3) * 90}ms`);
      }
      if (node.getBoundingClientRect().top < window.innerHeight * 0.95) node.classList.add("scroll-revealed");
      else observer.observe(node);
    });
    return () => observer.disconnect();
  }, [products, query]);

  const filtered = useMemo(() => products.filter(p => `${p.name} ${p.brand} ${p.notes}`.toLowerCase().includes(query.toLowerCase())), [products, query]);
  const share = async (product: Product) => {
    const url = `${window.location.origin}/product/${product.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `${product.name} · ${product.brand}`, text: `${product.description} — ${formatPrice(product.price)} · ${product.size}`, url });
      else { await navigator.clipboard.writeText(`${product.name} — ${product.description} ${url}`); setNotice("Product link copied"); setTimeout(() => setNotice(""), 2400); }
    } catch { /* Share sheet dismissed. */ }
  };
  const order = (product: Product) => {
    const phone = normalizeWhatsAppNumber(localStorage.getItem("scentboss-whatsapp") || shopContact.whatsapp);
    const url = `${window.location.origin}/product/${product.id}`;
    const message = `Hello Scent Boss, I’d love to order ${product.name} by ${product.brand} (${product.size}) for ${formatPrice(product.price)}.\n\n${product.description}\n${url}`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  return <main className="catalog-page">
    <header className="site-header storefront-header"><BrandLogo/><nav><Link href="/">Home</Link><Link href="/fragrances" aria-current="page">Fragrance</Link><Link href="/#story">Our story</Link></nav><label className="header-search"><Search size={16}/><input type="search" aria-label="Search fragrances" placeholder="Search all fragrances" value={query} onChange={e => setQuery(e.target.value)}/></label><div className="header-actions"><Link href="/#service" className="bag-link">CONTACT <ArrowRight size={15}/></Link></div></header>
    <section className="catalog-hero"><div className="eyebrow dark"><span/> THE SCENT EDIT</div></section>
    <nav className="category-nav" aria-label="Shop by fragrance family">{fragranceCategories.map(category => <a key={category} href={`#${category.toLowerCase()}`}>{category}<ArrowRight size={13}/></a>)}</nav>
    <div className="catalog-content">{fragranceCategories.map(category => {
      const group = filtered.filter(product => product.category === category);
      return <section className="catalog-category" id={category.toLowerCase()} key={category}><div className="catalog-heading"><div><div className="eyebrow dark"><span/> SCENT FAMILY</div><h2>{category}</h2></div><span>{group.length} {group.length === 1 ? "fragrance" : "fragrances"}</span></div>{group.length ? <div className="product-grid">{group.map(product => <article className="product-card catalog-product" key={product.id}><Link className="product-image" href={`/product/${product.id}`} aria-label={`View ${product.name}`}><img src={product.image} alt={`${product.name} perfume`}/>{product.badge && <span className="product-badge">{product.badge}</span>}<span className="quick-view">DISCOVER SCENT <ArrowRight size={14}/></span></Link><div className="product-meta"><div><div className="product-brand">{product.brand}</div><Link className="product-name" href={`/product/${product.id}`}>{product.name}</Link></div><span className="price">{formatPrice(product.price)}</span></div><div className="product-bottom"><span>{product.size}</span><button className="add-button" onClick={() => order(product)}>ORDER VIA WHATSAPP <ArrowRight size={13}/></button><button className="share-mini" aria-label={`Share ${product.name}`} onClick={() => share(product)}><Share2 size={15}/></button></div></article>)}</div> : <p className="catalog-empty">No {category.toLowerCase()} fragrances match your search.</p>}</section>;
    })}</div>
    <section className="catalog-contact"><div><MapPin size={18}/><span>Visit us at {shopContact.location}</span></div><a href={`https://wa.me/${shopContact.whatsapp}`} target="_blank" rel="noreferrer">ASK US ABOUT A SCENT <ArrowRight size={14}/></a></section>
    <footer className="catalog-footer"><BrandLogo className="footer-brand"/><span>© 2026 SCENT BOSS · WORN CLOSE, REMEMBERED ALWAYS.</span><Link href="/">BACK TO HOME <ArrowRight size={14}/></Link></footer>
    {notice && <div className="toast"><Check size={16}/>{notice}</div>}
  </main>;
}

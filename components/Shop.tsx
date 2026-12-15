"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, ChevronDown, Instagram, MapPin, Menu, Music2, Phone, Search, Share2, ShieldCheck, Sparkles, Truck, Users, X } from "lucide-react";
import Link from "next/link";
import { categories, formatPrice, normalizeWhatsAppNumber, Product, shopContact, starterProducts } from "./data";
import BrandLogo from "./BrandLogo";

const imageFallback = "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85";

export default function Shop() {
  const [products, setProducts] = useState<Product[]>(starterProducts);
  const [category, setCategory] = useState("All fragrances");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [notice, setNotice] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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
    const targets = document.querySelectorAll<HTMLElement>(".collection .section-top, .collection .filter-row, .collection .product-card, .editorial-photo, .editorial-copy, .service > div, footer .footer-main > div, footer .footer-legal");
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("scroll-revealed");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });
    targets.forEach(node => {
      node.setAttribute("data-scroll-reveal", "");
      if (node.classList.contains("product-card")) {
        const index = Array.from(node.parentElement?.children || []).indexOf(node);
        node.style.setProperty("--scroll-delay", `${(index % 3) * 90}ms`);
      }
      if (node.getBoundingClientRect().top < window.innerHeight * 0.95) node.classList.add("scroll-revealed");
      else observer.observe(node);
    });
    return () => observer.disconnect();
  }, [products]);
  const filtered = useMemo(() => products.filter(p => (category === "All fragrances" || p.category === category) && `${p.name} ${p.brand}`.toLowerCase().includes(query.toLowerCase())), [products, category, query]);
  const share = async (product: Product) => {
    const url = `${window.location.origin}/product/${product.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `${product.name} · ${product.brand}`, text: `${product.description} — ${formatPrice(product.price)} · ${product.size}`, url });
      else { await navigator.clipboard.writeText(`${product.name} — ${product.description} ${url}`); setNotice("Product link copied"); setTimeout(() => setNotice(""), 2400); }
    } catch { /* share sheet dismissed */ }
  };
  const order = (p: Product) => {
    const phone = normalizeWhatsAppNumber(localStorage.getItem("scentboss-whatsapp") || shopContact.whatsapp);
    const url = `${window.location.origin}/product/${p.id}`;
    const msg = `Hello Scent Boss, I’d love to order ${p.name} by ${p.brand} (${p.size}) for ${formatPrice(p.price)}.\n\n${p.description}\n${url}`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };
  return <main>
    <header className={`site-header storefront-header${mobileNavOpen ? " mobile-nav-open" : ""}`}><BrandLogo/><nav aria-label="Main navigation"><Link href="/fragrances" onClick={() => setMobileNavOpen(false)}>Fragrance</Link><a href="#story" onClick={() => setMobileNavOpen(false)}>Our story</a><a href="#service" onClick={() => setMobileNavOpen(false)}>The experience</a></nav><label className="header-search"><Search size={16}/><input type="search" aria-label="Search fragrances" placeholder="Search fragrances" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" }); }}/></label><div className="header-actions"><Link href="/fragrances" className="bag-link">DISCOVER <ArrowRight size={15}/></Link><button type="button" className="mobile-menu" aria-label={mobileNavOpen ? "Close menu" : "Open menu"} aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen(open => !open)}>{mobileNavOpen ? <X size={20}/> : <Menu size={20}/>}</button></div></header>
    <section className="hero"><div className="hero-image" aria-hidden="true"/><div className="hero-wash" aria-hidden="true"/><div className="hero-copy"><h1 aria-label="scentboss">{Array.from("scentboss").map((letter, index) => <span key={`${letter}-${index}`} aria-hidden="true" style={{ animationDelay: `${index * 105 + 100}ms` }}>{letter}</span>)}</h1></div></section>
    <section className="collection section-wrap" id="collection"><div className="section-top"><div><div className="eyebrow dark"><span/> THE SCENT EDIT</div><h2>Find your <i>forever.</i></h2></div><p>A considered collection of rare finds and<br/>modern classics, chosen to stay with you.</p></div><div className="filter-row"><div className="filters">{categories.map(c => <button onClick={() => setCategory(c)} className={category === c ? "filter active" : "filter"} key={c}>{c}</button>)}</div><div className="searchbox"><Search size={15}/><input id="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find your fragrance"/><ChevronDown size={14}/></div></div>
      <div className="product-grid">{filtered.map((p, i) => <article className={`product-card ${i === 0 ? "featured-card" : ""}`} key={p.id}><button className="product-image" onClick={() => setSelected(p)} aria-label={`View ${p.name}`}><img src={p.image || imageFallback} alt={`${p.name} perfume`} />{p.badge && <span className="product-badge">{p.badge}</span>}<span className="quick-view">DISCOVER SCENT <ArrowRight size={14}/></span></button><div className="product-meta"><div><div className="product-brand">{p.brand}</div><button className="product-name" onClick={() => setSelected(p)}>{p.name}</button></div><span className="price">{formatPrice(p.price)}</span></div><div className="product-bottom"><span>{p.size} <span className="dot">·</span> {p.category}</span><button onClick={() => order(p)} className="add-button">ORDER VIA WHATSAPP <ArrowRight size={13}/></button><button className="share-mini" aria-label={`Share ${p.name}`} onClick={() => share(p)}><Share2 size={15}/></button></div></article>)}</div>
      {!filtered.length && <p className="empty-state">No fragrances found. Try another search.</p>}
    </section>
    <section className="editorial" id="story"><div className="editorial-photo"><img src="https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1100&q=85" alt="A quiet, sunlit fragrance ritual"/><span className="photo-caption">THE RITUAL OF YOU · EST. 2024</span></div><div className="editorial-copy"><div className="eyebrow"><span/> LESS, BUT BETTER</div><h2>A fragrance is<br/>never <i>just a scent.</i></h2><p>It’s the last thing you put on and the first thing they remember. We believe in finding your one — a scent that feels like you, only a little more so.</p><a href="#collection" className="text-link">OUR POINT OF VIEW <ArrowRight size={15}/></a><div className="editorial-no">01 <span>—</span> THE SCENT PHILOSOPHY</div></div></section>
    <section className="service" id="service"><div><ShieldCheck/><strong>AUTHENTIC, ALWAYS</strong><span>Every bottle, verified</span></div><div><Truck/><strong>DELIVERED WITH CARE</strong><span>Delivery details via WhatsApp</span></div><div><Sparkles/><strong>THE PERSONAL TOUCH</strong><span>A note from our studio</span></div></section>
    <footer><div className="footer-main"><div><BrandLogo className="footer-brand"/><p>A scent that says everything.<br/>Without saying a word.</p></div><div><span className="footer-label">EXPLORE</span><Link href="/fragrances">The collection</Link><a href="#story">Our story</a><Link href="/admin">Studio access</Link></div><div className="contact-column"><span className="footer-label">FIND US</span><a href={`https://wa.me/${shopContact.whatsapp}`} target="_blank" rel="noreferrer"><Phone size={14}/>{shopContact.phone}</a><span><MapPin size={14}/>{shopContact.location}</span><a href={shopContact.whatsappCommunity} target="_blank" rel="noreferrer"><Users size={14}/>WhatsApp community</a></div><div><span className="footer-label">FOLLOW SCENT BOSS</span><a href={shopContact.tiktok} target="_blank" rel="noreferrer"><Music2 size={14}/>TikTok · Scent Boss</a><a href={shopContact.instagram} target="_blank" rel="noreferrer"><Instagram size={14}/>Instagram · Scent Boss</a></div></div><div className="footer-legal"><span>© 2026 SCENTBOSS. WORN CLOSE, REMEMBERED ALWAYS.</span><span>MADE WITH INTENTION <Sparkles size={11} className="gold-dot" aria-hidden="true"/></span></div></footer>
    {notice && <div className="toast"><Check size={16}/>{notice}</div>}
    {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><section className="product-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)}><X/></button><img src={selected.image || imageFallback} alt=""/><div className="modal-details"><div className="eyebrow dark"><span/>{selected.category.toUpperCase()} · {selected.size}</div><small>{selected.brand}</small><h2>{selected.name}</h2><strong className="modal-price">{formatPrice(selected.price)}</strong><p>{selected.description}</p><div className="modal-notes">NOTES <span>{selected.notes}</span></div><button className="gold-button" onClick={() => order(selected)}>ORDER VIA WHATSAPP <ArrowRight size={16}/></button><button className="text-link modal-share" onClick={() => share(selected)}>SHARE THIS SCENT <ArrowRight size={15}/></button></div></section></div>}
  </main>;
}

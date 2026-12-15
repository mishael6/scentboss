"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Box, Check, ChevronDown, Copy, ExternalLink, ImagePlus, LayoutDashboard, LogOut, MessageCircle, Package, Pencil, Plus, Search, Settings, Share2, ShieldCheck, ShoppingBag, Sparkles, Trash2, Upload, X } from "lucide-react";
import { formatPrice, normalizeWhatsAppNumber, Product, restoreProducts, shopContact, starterProducts } from "./data";
import BrandLogo from "./BrandLogo";

const empty: Product = { id: "", name: "", brand: "", category: "Woody", price: 0, size: "50 ml", image: "", description: "", notes: "" };
export default function Admin({ initialTab = "Overview" }: { initialTab?: "Overview" | "Products" | "Orders" }) {
  const [products, setProducts] = useState<Product[]>(starterProducts);
  const [form, setForm] = useState<Product>(empty);
  const [showForm, setShowForm] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [adminUsername, setAdminUsername] = useState("");
  const [currentUsername, setCurrentUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingCredentials, setSavingCredentials] = useState(false);
  const [databaseConnected, setDatabaseConnected] = useState(false);
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const tab = initialTab;
  useEffect(() => {
    setPhone(localStorage.getItem("scentboss-whatsapp") || shopContact.whatsapp);
    const loadProducts = async () => {
      try {
        const response = await fetch("/api/admin/products", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load products");
        setDatabaseConnected(Boolean(data.databaseConfigured));
        if (!data.databaseConfigured) {
          setProducts(restoreProducts(localStorage.getItem("scentboss-products")));
          return;
        }
        if (data.legacyImportNeeded) {
          const imported = await fetch("/api/admin/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "import-legacy", raw: localStorage.getItem("scentboss-products") }),
          });
          if (!imported.ok) throw new Error("Could not move this browser’s saved products into the shared database.");
          const refreshed = await fetch("/api/admin/products", { cache: "no-store" });
          const refreshedData = await refreshed.json();
          if (!refreshed.ok) throw new Error(refreshedData.error || "Could not reload products");
          setProducts(refreshedData.products);
        } else setProducts(data.products);
      } catch (error) {
        tell(error instanceof Error ? error.message : "Could not load products");
      }
    };
    void loadProducts();
    fetch("/api/admin/credentials", { cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error("Could not load admin credentials");
      const data = await response.json();
      setAdminUsername(data.username || "");
      setCurrentUsername(data.username || "");
    }).catch(() => tell("Could not load admin credentials"));
  }, []);
  const tell = (text: string) => { setNotice(text); setTimeout(() => setNotice(""), 2400); };
  const publish = async (e: FormEvent) => {
    e.preventDefault();
    const editing = Boolean(form.id);
    const product = { ...form, id: form.id || form.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""), image: form.image || starterProducts[0].image };
    try {
      const response = await fetch("/api/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this product");
      setProducts(current => current.some(item => item.id === data.product.id) ? current.map(item => item.id === data.product.id ? data.product : item) : [data.product, ...current]);
      setForm(empty); setShowForm(false); tell(editing ? "Product changes are live in the shared shop" : "Fragrance published to the shared shop");
    } catch (error) { tell(error instanceof Error ? error.message : "Could not save this product"); }
  };
  const share = async (p: Product) => { const url = `${window.location.origin}/product/${p.id}`; try { if (navigator.share) await navigator.share({ title: `${p.name} · ${p.brand}`, text: `${p.description} — ${formatPrice(p.price)} · ${p.size}`, url }); else { await navigator.clipboard.writeText(`${p.name} — ${p.description} ${url}`); tell("Product link copied"); } } catch { /* dismissed */ } };
  const edit = (product: Product) => { setForm({ ...product }); setShowForm(true); };
  const remove = async (id: string) => {
    const product = products.find(p => p.id === id);
    if (!product || !window.confirm(`Delete ${product.name} from the shop?`)) return;
    try {
      const response = await fetch("/api/admin/products", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete this product");
      setProducts(current => current.filter(item => item.id !== id)); setShowForm(false); tell("Product removed from the shared shop");
    } catch (error) { tell(error instanceof Error ? error.message : "Could not delete this product"); }
  };
  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { tell("Choose an image file to upload"); return; }
    if (file.size > 12 * 1024 * 1024) { tell("Choose an image smaller than 12 MB"); return; }
    setUploading(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image canvas unavailable");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      setForm(current => ({ ...current, image: canvas.toDataURL("image/webp", 0.82) }));
      tell("Product image uploaded");
    } catch { tell("Could not read that image. Choose another file."); }
    finally { setUploading(false); event.target.value = ""; }
  };
  const updateAdminCredentials = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) { tell("The new passwords don’t match"); return; }
    setSavingCredentials(true);
    try {
      const response = await fetch("/api/admin/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentUsername, currentPassword, username: adminUsername, password: newPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update admin credentials");
      setCurrentUsername(result.username);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      tell("Admin login updated. Your .env login remains available as recovery access.");
    } catch (error) {
      tell(error instanceof Error ? error.message : "Could not update admin credentials");
    } finally { setSavingCredentials(false); }
  };
  const customCount = products.filter(p => !starterProducts.some(s => s.id === p.id)).length;
  const logout = async () => { await fetch("/api/admin/logout", { method: "POST" }); window.location.replace("/admin/login"); };
  return <div className="admin-shell"><aside className="admin-sidebar"><BrandLogo className="admin-brand"/><div className="sidebar-caption">COMMERCE</div>{[["Overview", "/admin", LayoutDashboard],["Products", "/admin/products", Package],["Orders", "/admin/orders", ShoppingBag]].map(([name, href, Icon]: any) => <Link key={name} href={href} onClick={() => setSettingsOpen(false)} className={`side-link ${tab === name && !settingsOpen ? "selected" : ""}`} aria-current={tab === name && !settingsOpen ? "page" : undefined}><Icon size={17}/>{name}{name === "Products" && <span className="side-count">{products.length}</span>}</Link>)}<div className="sidebar-caption second">STORE</div><button className={`side-link ${settingsOpen ? "selected" : ""}`} onClick={() => setSettingsOpen(open => !open)} aria-pressed={settingsOpen}><Settings size={17}/>Settings</button><div className="sidebar-bottom"><div className="profile"><div className="avatar">S</div><div><strong>Studio owner</strong><span>Administrator</span></div><button className="logout-button" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={16}/></button></div><Link className="back-to-shop" href="/"><ArrowLeft size={14}/> Back to storefront</Link></div></aside>
    <main className="admin-main"><header className="admin-topbar"><div><span>STOREFRONT</span><ArrowUpRight size={13}/><b>SCENTBOSS.COM</b></div><div><span className="live-dot"/> STORE LIVE <button className="admin-avatar">S</button></div></header><div className="admin-content">
      <div className="admin-title-row"><div><div className="eyebrow dark"><span/> YOUR STUDIO</div><h1>{settingsOpen ? "Settings" : tab === "Orders" ? "Orders" : tab === "Products" ? "Your products" : "Good morning."}</h1><p>{settingsOpen ? "Make the storefront yours." : tab === "Orders" ? "Review customer order conversations." : tab === "Products" ? "Manage the fragrances in your shop." : "A quick look at your fragrance business."}</p></div><div className="title-actions"><button className="outline-button" onClick={() => window.open("/", "_blank")}><ExternalLink size={15}/> VIEW SHOP</button>{tab !== "Orders" && <button className="gold-button admin-gold" onClick={() => { setForm(empty); setShowForm(true); }}><Plus size={16}/> ADD PRODUCT</button>}</div></div>
      {settingsOpen ? <section className="settings-card"><div><strong>WhatsApp orders</strong><p>Customer orders will open a chat with this number in international format. Ghana local numbers beginning with 0 are converted automatically.</p></div><div className="setting-input"><span>WHATSAPP NUMBER</span><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="e.g. 233558585302"/><button className="gold-button admin-gold" onClick={() => { const normalized = normalizeWhatsAppNumber(phone); setPhone(normalized); localStorage.setItem("scentboss-whatsapp", normalized); tell("WhatsApp number saved"); }}>SAVE SETTINGS</button></div><form className="credential-settings" onSubmit={updateAdminCredentials}><div><strong>Admin sign-in</strong><p>Choose a login username and password for everyday use. Your original environment login will continue to work as recovery access.</p></div><div className="credential-grid"><label>CURRENT USERNAME<input required autoComplete="username" value={currentUsername} onChange={e => setCurrentUsername(e.target.value)} /></label><label>CURRENT PASSWORD<input required type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label><label>NEW USERNAME<input required minLength={3} maxLength={64} value={adminUsername} onChange={e => setAdminUsername(e.target.value)} /></label><label>NEW PASSWORD<input required type="password" autoComplete="new-password" minLength={12} maxLength={256} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="At least 12 characters" /></label><label>CONFIRM NEW PASSWORD<input required type="password" autoComplete="new-password" minLength={12} maxLength={256} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></label></div><button className="gold-button admin-gold" disabled={savingCredentials}>{savingCredentials ? "SAVING LOGIN…" : "UPDATE ADMIN LOGIN"}</button></form><div className="demo-note"><Sparkles size={16}/>{databaseConnected ? "Products are saved in the shared MongoDB catalog and sync for all visitors. WhatsApp settings stay in this browser." : "Product changes won’t sync until MONGODB_URI is configured. The admin login and WhatsApp settings are stored separately."}</div></section> : <>
        {tab === "Overview" && <div className="stats-grid"><div className="stat-card"><span>LIVE PRODUCTS</span><div>{products.length}<span className="stat-icon"><Package size={18}/></span></div><small><i><ArrowUp size={10}/>{customCount} added</i> in your studio</small></div><div className="stat-card"><span>ORDERS THIS MONTH</span><div>—<span className="stat-icon"><ShoppingBag size={18}/></span></div><small>Orders are handled in WhatsApp</small></div><div className="stat-card"><span>STORE STATUS</span><div className="status-value"><span className="live-dot"/> Live<span className="stat-icon"><Sparkles size={18}/></span></div><small>Your shop is open to the world</small></div></div>}
        {tab === "Orders" ? <section className="orders-empty"><div className="orders-icon"><MessageCircle size={25}/></div><div className="eyebrow dark"><span/> WHATSAPP CHECKOUT</div><h2>Orders happen in your WhatsApp.</h2><p>Customers send their order details to your shop through WhatsApp. This version doesn’t save or sync those chats into an order list, so there are no order records to display here yet.</p><div className="orders-steps"><div><span>01</span><strong>Customer places an order</strong><small>Your product link opens a prefilled WhatsApp chat.</small></div><div><span>02</span><strong>You confirm in WhatsApp</strong><small>Reply to arrange payment and delivery.</small></div></div><div className="orders-note"><ShieldCheck size={16}/> Customer conversations stay in your WhatsApp account.</div><Link className="gold-button orders-shop-link" href="/"><ExternalLink size={14}/> VIEW STOREFRONT</Link></section> : <section className="inventory-card"><div className="inventory-head"><div><div className="eyebrow dark"><span/> THE COLLECTION</div><h2>{tab === "Products" ? "All fragrances" : "Recently added"}</h2></div>{tab === "Overview" && <Link className="admin-text-link" href="/admin/products">VIEW ALL PRODUCTS <ArrowUpRight size={14}/></Link>}</div><div className="inventory-toolbar"><div className="admin-search"><Search size={15}/><input placeholder="Search products"/></div><button className="filter-button">All products <ChevronDown size={13}/></button><span className="inventory-total">{products.length} products</span></div><div className="inventory-table"><div className="table-heading"><span>PRODUCT</span><span>STATUS</span><span>PRICE</span><span>CHANNEL</span><span/></div>{(tab === "Products" ? products : products.slice(0, 7)).map(p => <div className="table-row" key={p.id}><div className="table-product"><img src={p.image} alt=""/><div><strong>{p.name}</strong><span>{p.brand}</span></div></div><span className="published"><i/> Published</span><strong className="table-price">{formatPrice(p.price)}</strong><span className="channel">Online store</span><div className="row-actions"><button title="Share product" onClick={() => share(p)}><Share2 size={16}/></button><button title="Edit product" onClick={() => edit(p)}><Pencil size={15}/></button><button title="Delete product" onClick={() => remove(p.id)}><Trash2 size={15}/></button><button title="Copy product link" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/product/${p.id}`); tell("Product link copied"); }}><Copy size={15}/></button></div></div>)}</div><div className="table-footer">Showing {Math.min(products.length, tab === "Products" ? products.length : 7)} of {products.length} products <span>SHARE A PRODUCT TO WHATSAPP STATUS FROM YOUR PHONE <ArrowUpRight size={12}/></span></div></section>}
      </>}
    </div></main>
    {showForm && <div className="modal-backdrop" onClick={() => setShowForm(false)}><form className="admin-modal" onSubmit={publish} onClick={e => e.stopPropagation()}><button type="button" className="modal-close" onClick={() => setShowForm(false)}><X/></button><div className="eyebrow dark"><span/> THE COLLECTION</div><h2>{form.id ? "Edit fragrance" : "Add a fragrance"}</h2><p>{form.id ? "Update this product in your shop." : "Give your next signature scent a place to be found."}</p><div className="form-grid"><label>FRAGRANCE NAME<input required value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="e.g. Velvet Oud"/></label><label>HOUSE / BRAND<input required value={form.brand} onChange={e => setForm({...form, brand:e.target.value})} placeholder="e.g. Maison ..."/></label><label>PRICE (GH₵)<input required type="number" min="1" value={form.price || ""} onChange={e => setForm({...form, price:Number(e.target.value)})} placeholder="185"/></label><label>SIZE<input value={form.size} onChange={e => setForm({...form, size:e.target.value})}/></label><label>CATEGORY<select value={form.category} onChange={e => setForm({...form, category:e.target.value})}>{["Woody","Floral","Fresh","Oriental"].map(c => <option key={c}>{c}</option>)}</select></label><label className="wide image-upload-label">PRODUCT IMAGE<div className="image-upload-control">{form.image && <img className="image-upload-preview" src={form.image} alt="Selected product"/>}<div className="image-upload-fields"><div className="image-upload-actions"><button type="button" className="outline-button" disabled={uploading} onClick={() => imageInput.current?.click()}><Upload size={15}/>{uploading ? "OPTIMIZING IMAGE…" : "UPLOAD IMAGE"}</button><span>JPG, PNG or WebP · up to 12 MB</span></div></div><input ref={imageInput} className="image-upload-file" type="file" accept="image/*" onChange={uploadImage}/></div></label><label className="wide">DESCRIPTION<textarea required value={form.description} onChange={e => setForm({...form, description:e.target.value})} placeholder="Tell us how it feels to wear…"/></label><label className="wide">SCENT NOTES<input value={form.notes} onChange={e => setForm({...form, notes:e.target.value})} placeholder="Bergamot · Cedar · Musk"/></label></div><div className="form-foot"><button type="button" className="outline-button" onClick={() => setShowForm(false)}>CANCEL</button><button className="gold-button admin-gold"><Check size={15}/> {form.id ? "SAVE CHANGES" : "PUBLISH PRODUCT"}</button></div></form></div>}
    {notice && <div className="toast"><Check size={16}/>{notice}</div>}
  </div>;
}

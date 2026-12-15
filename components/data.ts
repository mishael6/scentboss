export type Product = { id: string; name: string; brand: string; category: string; price: number; size: string; image: string; description: string; notes: string; badge?: string; featured?: boolean };

export const starterProducts: Product[] = [
  { id: "oud-satin", name: "Oud Satin Mood", brand: "Maison Francis Kurkdjian", category: "Woody", price: 285, size: "70 ml", image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85", description: "A velvet embrace of oud, rose and amber. The kind of fragrance that lingers long after you leave.", notes: "Bulgarian rose · Oud · Vanilla amber", badge: "BESTSELLER", featured: true },
  { id: "rose-noir", name: "Rose Noir", brand: "Atelier des Ors", category: "Floral", price: 210, size: "50 ml", image: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=85", description: "Dark petals meet luminous spice in a modern rose made for the after hours.", notes: "Black rose · Saffron · Patchouli", badge: "NEW ARRIVAL" },
  { id: "santal-33", name: "Santal 33", brand: "Le Labo", category: "Woody", price: 245, size: "50 ml", image: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85", description: "Smoky, leathery and quietly magnetic. An icon with a soul of its own.", notes: "Sandalwood · Cardamom · Leather", featured: true },
  { id: "neroli-portofino", name: "Neroli Portofino", brand: "Tom Ford", category: "Fresh", price: 195, size: "50 ml", image: "https://images.unsplash.com/photo-1590736969955-71cc94901144?auto=format&fit=crop&w=900&q=85", description: "The bright, crystalline air of the Italian Riviera, bottled in a sunlit moment.", notes: "Neroli · Bergamot · Amber", badge: "LIMITED" },
  { id: "tobacco-vanille", name: "Tobacco Vanille", brand: "Tom Ford", category: "Oriental", price: 310, size: "50 ml", image: "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=900&q=85", description: "Warm tobacco leaf and creamy vanilla: opulent comfort with a little edge.", notes: "Tobacco leaf · Tonka · Vanilla", featured: true },
  { id: "bal-dafrique", name: "Bal d'Afrique", brand: "Byredo", category: "Fresh", price: 230, size: "50 ml", image: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85", description: "A vibrant love letter to Paris through the lens of Africa: warm, bright, full of life.", notes: "Lemon · African marigold · Vetiver" },
];

export const categories = ["All fragrances", "Woody", "Floral", "Fresh", "Oriental"];

export const shopContact = {
  phone: "0558585302",
  whatsapp: "233558585302",
  location: "Onion Market (Kumasi)",
  tiktok: "https://www.tiktok.com/@mr.nell01?_r=1&_t=ZS-9CFQdc9bmvG",
  instagram: "https://www.instagram.com/scentboss.gh?cnvx=MWc0bjR2OXVmdzhmNQ==",
  whatsappCommunity: "https://chat.whatsapp.com/BhJ9gRkXKsuHFJIcJEJ3HU?s=cl&p=a&iam=2",
};

export function normalizeWhatsAppNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  return digits;
}

export function formatPrice(price: number) {
  return `GH₵${new Intl.NumberFormat("en-GH", { maximumFractionDigits: 0 }).format(price)}`;
}

export function restoreProducts(raw: string | null): Product[] {
  if (!raw) return starterProducts;
  try {
    const saved = JSON.parse(raw);
    const starterIds = new Set(starterProducts.map(product => product.id));
    if (Array.isArray(saved)) {
      const custom = saved.filter((product): product is Product => product && typeof product.id === "string" && !starterIds.has(product.id));
      return [...starterProducts, ...custom];
    }
    if (saved && Array.isArray(saved.products)) {
      const stored = saved.products.filter((product: unknown): product is Product => Boolean(product && typeof product === "object" && "id" in product && typeof product.id === "string"));
      const storedById = new Map(stored.map((product: Product): [string, Product] => [product.id, product]));
      const deletedIds = new Set<string>(Array.isArray(saved.deletedIds) ? saved.deletedIds.filter((id: unknown): id is string => typeof id === "string") : []);
      const builtIns = starterProducts.filter(product => !deletedIds.has(product.id)).map(product => storedById.get(product.id) || product);
      const custom = stored.filter((product: Product) => !starterIds.has(product.id));
      return [...builtIns, ...custom];
    }
  } catch { /* Fall back to the starter collection when saved browser data is invalid. */ }
  return starterProducts;
}

export function persistProducts(products: Product[]) {
  const presentIds = new Set(products.map(product => product.id));
  const deletedIds = starterProducts.filter(product => !presentIds.has(product.id)).map(product => product.id);
  localStorage.setItem("scentboss-products", JSON.stringify({ products, deletedIds }));
}

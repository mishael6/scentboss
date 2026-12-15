import { Db, MongoClient } from "mongodb";
import { restoreProducts, starterProducts, type Product } from "@/components/data";

const globalForMongo = globalThis as typeof globalThis & {
  scentbossMongoClient?: MongoClient;
  scentbossMongoClientPromise?: Promise<MongoClient>;
};

export function hasProductDatabase() {
  return Boolean(process.env.MONGODB_URI);
}

async function getDatabase(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Product database is not configured. Add MONGODB_URI to the server environment.");

  if (!globalForMongo.scentbossMongoClientPromise) {
    const client = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 10_000 });
    globalForMongo.scentbossMongoClient = client;
    globalForMongo.scentbossMongoClientPromise = client.connect().catch(error => {
      globalForMongo.scentbossMongoClient = undefined;
      globalForMongo.scentbossMongoClientPromise = undefined;
      throw error;
    });
  }

  const client = await globalForMongo.scentbossMongoClientPromise;
  return client.db(process.env.MONGODB_DB_NAME || "scentboss");
}

type CatalogDocument = Product & { _id: string; createdAt?: Date; updatedAt?: Date };

async function ensureCatalog(db: Db) {
  const products = db.collection<CatalogDocument>("products");
  const metadata = db.collection<{ _id: string; value: string }>("catalog_meta");

  // Starter products are initial data, not defaults to restore on every request.
  // Re-seeding here made deleted built-in products reappear after each catalog read.
  if (!(await metadata.findOne({ _id: "seeded-v1" }))) {
    await Promise.all(starterProducts.map(product => products.updateOne(
      { _id: product.id },
      { $setOnInsert: { ...product, _id: product.id, createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true },
    )));
    await metadata.updateOne({ _id: "seeded-v1" }, { $setOnInsert: { value: "true" } }, { upsert: true });
  }
  return { products, metadata };
}

function fromDocument(document: CatalogDocument): Product {
  const { _id: _ignored, createdAt: _createdAt, updatedAt: _updatedAt, ...product } = document;
  return product;
}

export async function getProducts(): Promise<Product[]> {
  if (!hasProductDatabase()) return starterProducts;
  const db = await getDatabase();
  const { products } = await ensureCatalog(db);
  const documents = await products.find({}).sort({ createdAt: 1, _id: 1 }).toArray();
  return documents.map(fromDocument);
}

export async function getProduct(id: string): Promise<Product | undefined> {
  if (!hasProductDatabase()) return starterProducts.find(product => product.id === id);
  const db = await getDatabase();
  const { products } = await ensureCatalog(db);
  const document = await products.findOne({ _id: id });
  return document ? fromDocument(document) : undefined;
}

export async function getAdminProducts() {
  if (!hasProductDatabase()) return { products: starterProducts, databaseConfigured: false, legacyImportNeeded: false };
  const db = await getDatabase();
  const { metadata } = await ensureCatalog(db);
  const [products, imported] = await Promise.all([
    getProducts(),
    metadata.findOne({ _id: "legacy-imported-v1" }),
  ]);
  return { products, databaseConfigured: true, legacyImportNeeded: !imported };
}

export async function saveCatalogProduct(product: Product) {
  const db = await getDatabase();
  const { products } = await ensureCatalog(db);
  const { id, ...fields } = product;
  await products.updateOne(
    { _id: id },
    { $set: { ...fields, id, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true },
  );
}

export async function deleteCatalogProduct(id: string) {
  const db = await getDatabase();
  const { products } = await ensureCatalog(db);
  await products.deleteOne({ _id: id });
}

export async function importLegacyCatalog(raw: string | null) {
  const db = await getDatabase();
  const { products, metadata } = await ensureCatalog(db);
  if (await metadata.findOne({ _id: "legacy-imported-v1" })) return;

  if (raw) {
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { parsed = null; }
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const deletedIds = (parsed as { deletedIds?: unknown }).deletedIds;
      if (Array.isArray(deletedIds)) {
        const builtInIds = deletedIds.filter((id): id is string => typeof id === "string" && starterProducts.some(product => product.id === id));
        if (builtInIds.length) await products.deleteMany({ _id: { $in: builtInIds } });
      }
    }
    try {
      const restored = restoreProducts(raw);
      for (const product of restored) await saveCatalogProduct(product);
    } catch { /* Ignore invalid local browser data and keep the seeded catalog. */ }
  }

  await metadata.updateOne({ _id: "legacy-imported-v1" }, { $setOnInsert: { value: "true" } }, { upsert: true });
}

export function productImageUrl(product: Product, siteOrigin?: string) {
  if (!product.image.startsWith("data:image/")) return product.image;
  const path = `/api/products/${encodeURIComponent(product.id)}/image`;
  return siteOrigin ? new URL(path, siteOrigin).toString() : path;
}

export function validateProduct(value: unknown): Product | null {
  if (!value || typeof value !== "object") return null;
  const product = value as Partial<Product>;
  const text = (field: unknown, max: number) => typeof field === "string" && field.trim().length > 0 && field.length <= max;
  if (!text(product.id, 120) || !/^[a-z0-9][a-z0-9-]*$/.test(product.id!)) return null;
  if (!text(product.name, 160) || !text(product.brand, 160) || !text(product.category, 40)) return null;
  if (!Number.isSafeInteger(product.price) || (product.price ?? -1) < 0) return null;
  if (!text(product.size, 50) || !text(product.image, 6_000_000) || !text(product.description, 2000)) return null;
  if (typeof product.notes !== "string" || product.notes.length > 500) return null;
  if (product.badge !== undefined && (typeof product.badge !== "string" || product.badge.length > 40)) return null;
  return {
    id: product.id!, name: product.name!.trim(), brand: product.brand!.trim(), category: product.category!.trim(),
    price: product.price!, size: product.size!.trim(), image: product.image!, description: product.description!.trim(),
    notes: product.notes, ...(product.badge ? { badge: product.badge.trim() } : {}), featured: Boolean(product.featured),
  };
}

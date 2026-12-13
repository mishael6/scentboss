import CatalogPage from "@/components/CatalogPage";
import "./catalog.css";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata = {
  title: "The Collection · Scent Boss",
  description: "Explore Scent Boss fragrances by scent family: woody, floral, fresh, and oriental perfumes.",
};

export default function FragrancesPage() { return <CatalogPage/>; }

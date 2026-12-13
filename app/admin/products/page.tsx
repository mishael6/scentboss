import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Admin from "@/components/Admin";
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from "@/lib/admin-auth";
import "../admin-auth.css";
import "../product-form.css";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata = { title: "Products · Scentboss Studio" };
export default async function AdminProductsPage() {
  const cookieStore = await cookies();
  if (!isValidAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) redirect("/admin/login?next=%2Fadmin%2Fproducts");
  return <Admin initialTab="Products"/>;
}

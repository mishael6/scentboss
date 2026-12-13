import Admin from "@/components/Admin";
import "./admin-auth.css";
import "./product-form.css";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from "@/lib/admin-auth";

export const metadata = { title: "Studio · Scentboss" };
export default async function AdminPage() {
  const cookieStore = await cookies();
  if (!isValidAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) redirect("/admin/login?next=%2Fadmin");
  return <Admin />;
}

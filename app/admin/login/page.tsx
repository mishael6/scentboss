import Login from "@/components/AdminLogin";
import "../admin-auth.css";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata = { title: "Sign in · Scentboss Studio" };
export default function AdminLoginPage() { return <Login />; }

import Link from "next/link";

export default function BrandLogo({ className = "" }: { className?: string }) {
  return <Link href="/" className={`brand-logo ${className}`} aria-label="Scent Boss home"><img src="/scentboss-logo.jpg" alt="Scent Boss Luxury Perfume"/></Link>;
}

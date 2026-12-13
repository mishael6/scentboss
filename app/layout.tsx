import type { Metadata } from "next";
import "./globals.css";
import "./icons.css";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata: Metadata = {
  title: "Scentboss — The art of being remembered",
  description: "Considered fragrance. Unforgettable presence. Discover your next signature scent.",
  icons: {
    icon: "/scentboss-logo.jpg",
    shortcut: "/scentboss-logo.jpg",
    apple: "/scentboss-logo.jpg",
  },
  openGraph: {
    title: "Scentboss — The art of being remembered",
    description: "Considered fragrance. Unforgettable presence.",
    images: ["https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=85"],
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

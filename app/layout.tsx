import type { Metadata } from "next";
import "./globals.css";
import "./apps.css";
export const metadata: Metadata = {
  title: "Luxor STEM School Clubs",
  description: "Explore student clubs, discover workshops and follow news from Luxor STEM School.",
  icons: {icon:"/favicon.svg"},
};
export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Fortuna Connect Hub", template: "%s | Fortuna Connect Hub" },
  description: "Digital product, pricing and promotion management with publishing to connected websites.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

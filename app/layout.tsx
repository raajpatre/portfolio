import { ReactNode } from "react";
import "./globals.css";
import type { Metadata } from "next";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: "Raaj Patre",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      {/* We apply a base style here so that error pages get the right background. 
          Specific layout wrappers will add additional flex/min-h constraints. */}
      <body className="bg-bg-base text-text-primary font-mono antialiased overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}

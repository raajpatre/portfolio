import type { Metadata } from "next";

export const siteUrl = new URL("https://raajpatre.me");

export function pageMetadata(
  path: string,
  title: string,
  description: string,
  image = "/og.png",
  imageAlt = "Raaj Patre’s developer portfolio",
): Metadata {
  const url = new URL(path, siteUrl);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "Raaj Patre Portfolio",
      locale: "en_US",
      url,
      title,
      description,
      images: [{ url: image, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image, alt: imageAlt }],
    },
  };
}

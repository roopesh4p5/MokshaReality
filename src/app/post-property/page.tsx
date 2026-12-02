import React from "react";
import type { Metadata } from "next";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { PostPropertyClient } from "@/components/PostPropertyClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Post Your Property in Bengaluru for Sale, Resale or Lease",
  description:
    "List your apartment, villa, plot, or commercial space in Bengaluru with Moksha Realty. Verified owner mandates reviewed personally by Principal Realtor Neelima Gupta.",
  path: "/post-property",
  image: "/images/interior-luxury-living.jpg",
  imageAlt: "List your Bengaluru property with Moksha Realty",
});

export default function PostPropertyPage() {
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Post Property", url: "/post-property" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <PostPropertyClient />
    </>
  );
}

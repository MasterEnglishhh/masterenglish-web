import type { Metadata } from "next";
import { FAQ, HomePage } from "@/features/marketing";

const title = "MasterEnglish — Học có hướng. Tiến bộ có lý do.";
const description =
  "Học từ vựng nhớ đúng lúc và chuẩn bị cho TOEIC Nghe – Đọc. Miễn phí hoàn toàn, dành cho người ôn thi và người học tiếng Anh mỗi ngày.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url: "/",
    type: "website",
    locale: "vi_VN",
    siteName: "MasterEnglish",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-image.png"],
  },
};

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://masterenglish.app"
).replace(/\/+$/, "");

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "MasterEnglish",
      url: siteUrl,
      inLanguage: "vi",
      description,
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.items.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <HomePage />
    </>
  );
}

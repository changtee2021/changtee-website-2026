import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TryOnClient } from "@/components/try-on/TryOnClient";
import { pageMetadata } from "@/lib/seo/meta";
import { langFromParams } from "@/lib/i18n/lang-param";
import { isTryOnEnabled } from "@/lib/try-on/flag";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  if (!isTryOnEnabled()) notFound();
  const locale = await langFromParams(params);
  return {
    ...pageMetadata({
      title: "เห็นม่านในห้องคุณก่อนสั่งตัด",
      description:
        locale === "th"
          ? "ลองทรงและสีผ้าม่านบนรูปห้องของลูกค้า แล้วให้ร้านติดต่อกลับ ไม่มีราคาในหน้านี้"
          : "Try curtain style and colour on a room photo, then ask the shop to call back. This page shows no prices.",
      path: "/try-on",
      locale,
    }),
    robots: { index: false, follow: false },
  };
}

export default function TryOnPage() {
  if (!isTryOnEnabled()) notFound();
  return <TryOnClient />;
}

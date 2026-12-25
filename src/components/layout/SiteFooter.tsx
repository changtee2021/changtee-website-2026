"use client";

import Image from "next/image";
import { LocaleLink as Link } from "@/components/i18n/LocaleLink";
import { BookOpen, Factory, FileText, Presentation, Users } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { LazyMapsEmbed } from "@/components/layout/LazyMapsEmbed";
import { SocialLinks } from "@/components/layout/SocialLinks";
import { CookieSettingsButton } from "@/components/legal/CookieSettingsButton";
import { BrochureLink } from "@/components/catalog/BrochureLink";
import { LanguageToggle } from "@/components/layout/LanguageToggle";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/use-i18n";
import { useTx } from "@/lib/i18n/use-tx";

export function SiteFooter() {
  const pathname = usePathname();
  const year = new Date().getFullYear();
  const { t, locale } = useI18n();
  const { tx } = useTx();
  if (pathname.includes("/try-on")) return null;
  const mapsSrc =
    locale === "en"
      ? siteConfig.mapsEmbedUrl.replace("hl=th", "hl=en")
      : siteConfig.mapsEmbedUrl;

  return (
    <footer className="mt-auto border-t border-line bg-panel">
      <div className="mx-auto max-w-site px-4 py-8 sm:px-10 sm:py-12 lg:px-20 xl:px-24">
        <div className="grid gap-8 md:grid-cols-2 md:gap-8 lg:grid-cols-[1.15fr_1fr_0.95fr] lg:gap-10">
          <div>
            <div className="flex items-start gap-3">
              <Image
                src="/images/brand/logo-footer.png"
                alt=""
                width={48}
                height={60}
                className="h-12 w-auto shrink-0 object-contain dark:hidden sm:h-16"
              />
              <Image
                src="/images/brand/logo-changtee-white.png"
                alt=""
                width={80}
                height={100}
                className="hidden h-12 w-auto shrink-0 object-contain mix-blend-screen dark:block sm:h-16"
              />
              <div className="min-w-0">
                <div className="font-display text-lg font-bold uppercase tracking-wide text-navy sm:text-xl">
                  {siteConfig.nameEn}
                </div>
                <div className="text-sm font-semibold leading-5 text-brand-red">
                  {siteConfig.concept}
                </div>
                <div className="text-sm font-light leading-5 text-navy">
                  Curtain & Blinds Service Solution
                </div>
              </div>
            </div>
            <div className="mt-4 h-px w-16 bg-brand-red" />
            <p className="mt-4 max-w-sm text-sm leading-6 text-muted">
              {t("footer.description")}
            </p>
            <SocialLinks className="mt-5" size={34} />
            <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Link
                href="/quote"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-red px-3.5 text-xs font-semibold text-white transition hover:bg-brand-red-soft active:opacity-90"
              >
                <FileText className="size-4 shrink-0" strokeWidth={2.1} aria-hidden />
                {t("footer.quote")}
              </Link>
              <BrochureLink className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3.5 text-xs font-semibold text-navy transition hover:bg-paper active:opacity-90">
                <BookOpen className="size-4 shrink-0" strokeWidth={2.1} aria-hidden />
                {t("footer.brochure")}
              </BrochureLink>
              <Link
                href="/visit-factory"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3.5 text-xs font-semibold text-navy transition hover:bg-paper active:opacity-90"
              >
                <Factory className="size-4 shrink-0" strokeWidth={2.1} aria-hidden />
                {t("footer.factory")}
              </Link>
              <Link
                href="/visit-factory?mode=presentation"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3.5 text-xs font-semibold text-navy transition hover:bg-paper active:opacity-90"
              >
                <Presentation className="size-4 shrink-0" strokeWidth={2.1} aria-hidden />
                {t("footer.presentation")}
              </Link>
              <Link
                href="/careers"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3.5 text-xs font-semibold text-navy transition hover:bg-paper active:opacity-90 sm:col-span-2"
              >
                <Users className="size-4 shrink-0" strokeWidth={2.1} aria-hidden />
                {t("footer.careers")}
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-navy">
              {t("footer.contact")}
            </h3>
            <div className="mt-1 h-0.5 w-10 bg-brand-red" />

            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">
              SALE Tel
            </p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {siteConfig.saleContacts.map((c) => (
                <li
                  key={c.phoneTel}
                  className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <span className="text-muted">{tx(c.name)}</span>
                  <a
                    href={`tel:${c.phoneTel}`}
                    className="shrink-0 font-medium text-navy hover:text-brand-red"
                  >
                    {c.phoneDisplay}
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-5 space-y-2 text-sm">
              <p>
                <span className="text-muted">Email</span>
                <br />
                <a
                  href={`mailto:${siteConfig.emailTo}`}
                  className="font-medium break-all text-navy hover:text-brand-red"
                >
                  {siteConfig.emailTo}
                </a>
              </p>
              <p>
                <span className="text-muted">LINE</span>
                <br />
                <a
                  href={siteConfig.lineUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#06C755] hover:underline"
                >
                  {siteConfig.lineId}
                </a>
              </p>
              <p className="leading-6 text-ink/80">
                {t("footer.address1")}
                <br />
                {t("footer.address2")}
                <br />
                {t("footer.address3")}
              </p>
              <p className="text-muted">{t("footer.hours")}</p>
            </div>
          </div>

          <div className="md:col-span-2 lg:col-span-1">
            <h3 className="text-sm font-bold uppercase tracking-wide text-navy">
              {t("footer.location")}
            </h3>
            <div className="mt-1 h-0.5 w-10 bg-brand-red" />
            <div className="mt-4 overflow-hidden rounded-xl border border-line bg-paper">
              <LazyMapsEmbed
                title={t("footer.mapsTitle")}
                src={mapsSrc}
                className="aspect-[4/3] w-full lg:aspect-square"
              />
            </div>
            <a
              href={siteConfig.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-navy hover:text-brand-red"
            >
              {t("footer.openMaps")}
            </a>
          </div>
        </div>
      </div>

      <div className="bg-[#0b1220] text-white">
        <div className="mx-auto flex max-w-site flex-col gap-3 px-4 py-4 text-xs text-white/70 sm:px-10 md:flex-row md:items-center md:justify-between lg:px-20 xl:px-24">
          <nav className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-0 sm:gap-y-1">
            <Link href="/privacy" className="hover:text-white">
              {t("footer.privacy")}
            </Link>
            <span className="mx-3 hidden text-white/30 sm:inline" aria-hidden>
              |
            </span>
            <Link href="/cookies" className="hover:text-white">
              {t("footer.cookies")}
            </Link>
            <span className="mx-3 hidden text-white/30 sm:inline" aria-hidden>
              |
            </span>
            <Link href="/terms" className="hover:text-white">
              {t("footer.terms")}
            </Link>
            <span className="mx-3 hidden text-white/30 sm:inline" aria-hidden>
              |
            </span>
            <CookieSettingsButton
              label={t("footer.cookieSettings")}
              className="text-left text-white/70 hover:text-white"
            />
          </nav>
          <div className="flex flex-wrap items-center gap-2.5">
            <LanguageToggle />
            <ThemeToggle />
            <p>
              © {year} {tx(siteConfig.legalName)}. {t("footer.rights")}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

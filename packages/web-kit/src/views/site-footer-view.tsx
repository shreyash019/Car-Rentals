import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { BRAND, FleetStreet, Logo, ThemeToggle, ZoneLink } from "@car-rentals/ui";

export type FooterLink = {
  label: string;
  href: string;
  /** Only for a page of another app. */
  zone?: ComponentProps<typeof ZoneLink>["zone"];
};
export type FooterGroup = { title: string; links: FooterLink[] };

type SiteFooterViewProps = {
  description: string;
  groups: FooterGroup[];
  /** Default: the brand's name. */
  owner?: string;
  /** A light band above the footer, e.g. where to find help. */
  children?: ReactNode;
};

const LINK = "fx-underline text-strong-foreground/85 hover:text-strong-foreground";

function FooterLinkView({ zone, href, label }: FooterLink) {
  return zone ? (
    <ZoneLink zone={zone} href={href} className={LINK}>
      {label}
    </ZoneLink>
  ) : (
    <Link href={href} className={LINK}>
      {label}
    </Link>
  );
}

/** Navy end of the public pages, with all their links. */
export function SiteFooterView({ description, groups, owner = BRAND.name, children }: SiteFooterViewProps) {
  return (
    <footer className="text-small print:hidden">
      {children}
      {/* The band is dark in both themes, so its links, buttons and focus lines always use the dark theme's colors. */}
      <div data-theme="dark" className="tone-strong">
        <div className="page-container flex flex-col gap-10 py-10">
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4 lg:grid-cols-[2fr_repeat(4,1fr)]">
            <div className="col-span-full flex flex-col items-start gap-3 lg:col-span-1">
              <Logo />
              <p className="max-w-xs text-strong-foreground/85">{description}</p>
            </div>
            {groups.map(({ title, links }) => (
              <nav key={title} aria-label={title}>
                <p className="font-semibold">{title}</p>
                <ul className="mt-3 flex flex-col items-start gap-3">
                  {links.map((link) => (
                    <li key={link.label}>
                      <FooterLinkView {...link} />
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-strong-foreground/20 pt-4 text-strong-foreground/85">
            <span>© {owner}</span>
            <ThemeToggle />
          </div>
        </div>
        <FleetStreet />
      </div>
    </footer>
  );
}

import type { ReactNode } from "react";
import Link from "next/link";
import { BRAND, Logo, ThemeToggle, ZoneLink } from "@car-rentals/ui";

const GROUPS = [
  {
    title: "Travel",
    links: [
      { href: "/cab", label: "Cab" },
      { href: "/hourly", label: "Hourly" },
      { href: "/self-drive", label: "Self-drive" },
      { href: "/offers", label: "Offers" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/pricing", label: "Prices" },
      { href: "/centres", label: "Centres" },
      { href: "/help", label: "Help" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/cancellation-policy", label: "Cancellation policy" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

/** The one login, and the page to open after it. */
const PARTNER_LOGINS = [
  { href: "/login?next=%2Fproviders%2Fdashboard", label: "Partner log in" },
  { href: "/login?next=%2Fproviders%2Fdriver", label: "Driver log in" },
];

const LINK = "fx-underline text-muted-foreground hover:text-foreground";

function LinkGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <nav aria-label={title}>
      <p className="font-semibold">{title}</p>
      <ul className="mt-3 flex flex-col items-start gap-3">{children}</ul>
    </nav>
  );
}

const Footer = () => {
  return (
    <footer className="border-t border-border bg-muted/50 text-small print:hidden">
      <div className="page-container flex flex-col gap-10 py-10">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4 lg:grid-cols-[2fr_repeat(4,1fr)]">
          <div className="col-span-full flex flex-col items-start gap-3 lg:col-span-1">
            <Logo />
            <p className="max-w-xs text-muted-foreground">{BRAND.description}</p>
          </div>
          {GROUPS.map(({ title, links }) => (
            <LinkGroup key={title} title={title}>
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className={LINK}>
                    {label}
                  </Link>
                </li>
              ))}
            </LinkGroup>
          ))}
          <LinkGroup title="Partners">
            <li>
              <ZoneLink zone="providers" href="/" className={LINK}>
                List your cars
              </ZoneLink>
            </li>
            {PARTNER_LOGINS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={LINK}>
                  {label}
                </Link>
              </li>
            ))}
          </LinkGroup>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border pt-4 text-muted-foreground">
          <span>© {BRAND.name}</span>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
};

export default Footer;

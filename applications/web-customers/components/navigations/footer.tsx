import Link from "next/link";
import { BRAND, buttonVariants } from "@car-rentals/ui";
import { SiteFooterView, type FooterGroup } from "@car-rentals/web-kit/views";
import { PARTNER_LOGINS, TRAVEL_LINKS } from "@/lib/site-links";

const GROUPS: FooterGroup[] = [
  { title: "Travel", links: [...TRAVEL_LINKS, { href: "/offers", label: "Offers" }] },
  {
    title: "Prices and help",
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
  { title: "Partners", links: [{ zone: "providers", href: "/", label: "List your cars" }, ...PARTNER_LOGINS] },
];

const OUTLINE = buttonVariants({ variant: "outline", size: "sm" });

export default function Footer() {
  return (
    <SiteFooterView description={BRAND.description} groups={GROUPS}>
      <div className="border-t border-border bg-primary-subtle">
        <div className="page-container flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-6">
          <p className="text-body font-semibold">Need help with a booking?</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/help" className={OUTLINE}>
              Help
            </Link>
            <Link href="/bookings" className={OUTLINE}>
              Your bookings
            </Link>
          </div>
        </div>
      </div>
    </SiteFooterView>
  );
}

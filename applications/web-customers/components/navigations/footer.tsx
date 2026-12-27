import Link from "next/link";
import { BRAND, ZoneLink } from "@car-rentals/ui";

const LINKS = [
  { href: "/pricing", label: "Prices" },
  { href: "/offers", label: "Offers" },
  { href: "/help", label: "Help" },
  { href: "/cancellation-policy", label: "Cancellation policy" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
];

const Footer = () => {
  return (
    <footer className="tone-deep print:hidden">
      <div className="page-container flex flex-col gap-6 py-8 text-small lg:flex-row lg:items-center lg:justify-between">
        <span>© {BRAND.name}</span>
        <nav aria-label="More pages">
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="fx-underline">
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <ZoneLink zone="providers" href="/" className="fx-underline">
                List your cars
              </ZoneLink>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;

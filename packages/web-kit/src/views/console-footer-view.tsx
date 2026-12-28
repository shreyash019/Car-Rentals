import Link from "next/link";
import { AppFooter, ZoneLink } from "@car-rentals/ui";

/** One thin line under the pages of partners, drivers and the team. Each of these apps has its own page `/roles`. */
export function ConsoleFooterView() {
  return (
    <AppFooter
      className="print:hidden"
      classNames={{ inner: "py-4" }}
      end={
        <nav aria-label="More" className="flex gap-6">
          <Link href="/roles" className="link">
            Help
          </Link>
          <ZoneLink zone="customers" href="/" className="link">
            Customer site
          </ZoneLink>
        </nav>
      }
    />
  );
}

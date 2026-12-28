import { AppFooter, ZoneLink } from "@car-rentals/ui";

/** One thin line under the pages of partners, drivers and the team. */
export function ConsoleFooterView() {
  return (
    <AppFooter
      className="print:hidden"
      classNames={{ inner: "py-4" }}
      end={
        <nav aria-label="Customer site" className="flex gap-6">
          <ZoneLink zone="customers" href="/help" className="link">
            Help
          </ZoneLink>
          <ZoneLink zone="customers" href="/" className="link">
            Customer site
          </ZoneLink>
        </nav>
      }
    />
  );
}

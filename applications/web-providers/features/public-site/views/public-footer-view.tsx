import { BRAND } from "@car-rentals/ui";
import { SiteFooterView, type FooterGroup } from "@car-rentals/web-kit/views";

const GROUPS: FooterGroup[] = [
  {
    title: "Partners",
    links: [
      { href: "#how-it-works", label: "How it works" },
      { href: "/onboarding", label: "Become a partner" },
    ],
  },
  {
    title: "Log in",
    links: [
      { zone: "customers", href: "/login?next=%2Fproviders%2Fdashboard", label: "Partner log in" },
      { zone: "customers", href: "/login?next=%2Fproviders%2Fdriver", label: "Driver log in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { zone: "customers", href: "/terms", label: "Terms" },
      { zone: "customers", href: "/privacy", label: "Privacy" },
    ],
  },
  {
    title: "Customers",
    links: [
      { zone: "customers", href: "/", label: "Customer site" },
      { zone: "customers", href: "/help", label: "Help" },
    ],
  },
];

export function PublicFooterView() {
  return <SiteFooterView owner={`${BRAND.name} Partners`} description="Reach more customers, fill empty days and get paid every week." groups={GROUPS} />;
}

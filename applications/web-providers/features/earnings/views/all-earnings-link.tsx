import Link from "next/link";

export const AllEarningsLink = ({ href }: { href: string }) => (
  <Link href={href} className="link text-small">
    See all earnings
  </Link>
);

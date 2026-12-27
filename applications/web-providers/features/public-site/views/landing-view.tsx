import Link from "next/link";
import { BRAND, Badge, Card, ZoneLink, buttonVariants } from "@car-rentals/ui";

const STEPS = [
  { title: "Create your account", body: "Tell us about your business and add your registration." },
  { title: "Get checked", body: "Our team checks your papers, usually within two working days." },
  { title: "List your cars", body: "Add cars, prices and free days, then start receiving bookings." },
];

export function LandingView() {
  return (
    <>
      <main className="flex-1">
        <section className="tone-strong">
          <div className="page-container section stack items-start">
            <h1 className="max-w-3xl">Grow your rental business with {BRAND.name}</h1>
            <p className="max-w-2xl text-body-lg">Reach more customers, fill empty days and get paid every week.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/onboarding" className={buttonVariants({ size: "lg", variant: "highlight" })}>
                Become a partner
              </Link>
              <Link href="/login" className={buttonVariants({ size: "lg", variant: "secondary" })}>
                Log in
              </Link>
            </div>
            <p>
              Do you drive for a partner?{" "}
              <Link href="/login?next=%2Fdriver" className="font-medium underline underline-offset-4">
                Driver log in
              </Link>
            </p>
          </div>
        </section>

        <section className="page-container section stack">
          <h2>How it works</h2>
          <ol className="auto-grid">
            {STEPS.map(({ title, body }, i) => (
              <li key={title}>
                <Card className="stack h-full gap-2">
                  <Badge tone="highlight" className="self-start">
                    Step {i + 1}
                  </Badge>
                  <h3>{title}</h3>
                  <p className="text-muted-foreground">{body}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="page-container flex flex-wrap justify-between gap-4 py-8 text-small text-muted-foreground">
          <span>© {BRAND.name} Partners</span>
          <ZoneLink zone="customers" href="/" className="link">
            Customer site
          </ZoneLink>
        </div>
      </footer>
    </>
  );
}

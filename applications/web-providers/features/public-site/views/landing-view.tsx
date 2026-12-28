import Link from "next/link";
import { BRAND, Badge, Card, ZoneLink, buttonVariants, cn } from "@car-rentals/ui";

const STEPS = [
  { title: "Create your account", body: "Tell us about your business and add your registration." },
  { title: "Get checked", body: "Our team checks your papers, usually within two working days." },
  { title: "List your cars", body: "Add cars, prices and free days, then start receiving bookings." },
];

export function LandingView() {
  return (
    <>
      <main className="flex-1">
        <section className="tone-deep">
          <div className="page-container section stack items-start">
            <h1 className="max-w-3xl">Grow your rental business with {BRAND.name}</h1>
            <p className="max-w-2xl text-body-lg">Reach more customers, fill empty days and get paid every week.</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {/* The background is dark in both themes, so the button is light in both. */}
              <Link
                href="/onboarding"
                className={cn(buttonVariants({ size: "lg" }), "bg-deep-foreground text-deep hover:bg-deep-foreground/90")}
              >
                Become a partner
              </Link>
              <ZoneLink zone="customers" href="/login?next=%2Fproviders%2Fdashboard" className="font-medium underline underline-offset-4">
                Log in
              </ZoneLink>
            </div>
            <p>
              Do you drive for a partner?{" "}
              <ZoneLink zone="customers" href="/login?next=%2Fproviders%2Fdriver" className="font-medium underline underline-offset-4">
                Driver log in
              </ZoneLink>
            </p>
          </div>
        </section>

        <section className="page-container section stack">
          <h2>How it works</h2>
          <ol className="auto-grid">
            {STEPS.map(({ title, body }, i) => (
              <li key={title}>
                <Card className="stack h-full gap-2">
                  <Badge tone="deep" className="self-start">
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

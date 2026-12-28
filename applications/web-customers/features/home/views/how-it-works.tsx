import { CarIllustration } from "@car-rentals/ui";
import { HomeSection } from "./home-section";

const STEPS = [
  { title: "Tell us the trip", body: "Choose your places, or the days you need a car." },
  { title: "Compare full prices", body: "You see every part of the price, with taxes on their own line." },
  { title: "Book and go", body: "Pay for a cab after the ride. Hourly and self-drive are paid when you book." },
];

export function HowItWorks() {
  return (
    <HomeSection id="how-it-works" title="How it works">
      {/* The car drives along the road while the page scrolls. */}
      <div aria-hidden="true" className="overflow-hidden">
        <div className="fx-car-scroll border-b-4 border-foreground/70 [--fx-car-width:7rem] sm:[--fx-car-width:10rem]">
          <div className="flex justify-end">
            <CarIllustration type="HATCHBACK" className="-mb-1 w-(--fx-car-width)" />
          </div>
        </div>
      </div>
      <ol className="mt-6 grid gap-6 md:grid-cols-3 md:gap-8">
        {STEPS.map(({ title, body }, i) => (
          <li key={title} className="flex gap-4">
            <span aria-hidden="true" className="tone-primary flex size-10 shrink-0 items-center justify-center rounded-full font-semibold">
              {i + 1}
            </span>
            <div>
              <h3>{title}</h3>
              <p className="mt-1 text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </HomeSection>
  );
}

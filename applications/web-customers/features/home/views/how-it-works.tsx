import type { ReactNode } from "react";
import { RoadStory } from "@car-rentals/ui";

const STEPS = [
  { title: "Tell us the trip", body: "Choose your places, or the days you need a car." },
  { title: "Compare full prices", body: "You see every part of the price, with taxes on their own line." },
  { title: "Book and go", body: "Pay for a cab after the ride. Hourly and self-drive are paid when you book." },
];

/** `children` is the rest of the page: it waits below while the car drives. */
export function HowItWorks({ children }: { children: ReactNode }) {
  return (
    <RoadStory id="how-it-works" title="How it works" steps={STEPS}>
      {children}
    </RoadStory>
  );
}

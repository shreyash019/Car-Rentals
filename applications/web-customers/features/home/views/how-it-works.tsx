const STEPS = [
  { title: "Tell us the trip", body: "Choose your places, or the days you need a car." },
  { title: "Compare full prices", body: "You see every part of the price, with taxes on their own line." },
  { title: "Book and go", body: "Pay for a cab after the ride. Hourly and self-drive are paid when you book." },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="page-container section flex flex-col gap-6">
      <h2 id="how-it-works">How it works</h2>
      <ol className="grid gap-8 md:grid-cols-3 md:gap-0">
        {STEPS.map(({ title, body }, i) => (
          <li key={title} className="group relative flex gap-4 md:flex-col md:pe-8">
            {/* Joins this step to the next one: down on phones, to the right on larger screens. */}
            <span
              aria-hidden="true"
              className="absolute start-5 top-10 -bottom-8 w-0.5 bg-border group-last:hidden md:start-10 md:end-0 md:top-5 md:bottom-auto md:h-0.5 md:w-auto"
            />
            <span aria-hidden="true" className="tone-primary-subtle relative flex size-10 shrink-0 items-center justify-center rounded-full font-semibold">
              {i + 1}
            </span>
            <div>
              <h3>{title}</h3>
              <p className="mt-1 text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

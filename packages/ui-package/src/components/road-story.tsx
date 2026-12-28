"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { toCarPlace } from "../lib/road-story";
import { CarIllustration, type CarType } from "./car-illustration";
import { Skyline } from "./street";

/** Height of AppHeader. The story never stands behind it. */
const HEADER_PX = 64;
/** How far people scroll for the whole trip, in screens. */
const TRIP_SCREENS = 1.2;
/** A pause this long means that the scrolling has ended. */
const IDLE_MS = 160;
/** Radius of a wheel as part of the width of the car. */
const WHEEL = 0.06;

export type RoadStoryProps = {
  /** Of the heading, for links and `aria-labelledby`. */
  id: string;
  title: string;
  /** Three work best: they stand next to each other below the road. */
  steps: { title: string; body: string }[];
  car?: CarType;
  /** Everything that comes after it on the page. It waits below the story while the car drives, so there is no gap. */
  children?: ReactNode;
};

/**
 * Steps along a road. In the middle of the screen the page waits while people scroll down: the car follows the scrolling, and
 * each step appears when the car stops there. It never plays backwards. Once it has left the screen at the bottom, it is ready to
 * play again.
 *
 * How the page waits: the story and everything after it are one sticky box, and the empty road for the trip is behind that
 * box, at the end of the page. So the story itself is no higher than its content.
 *
 * All steps simply stand there without JavaScript, with less motion, for people who use the Tab key, and when the story is
 * higher than the screen. No parent may have `overflow: hidden`, or the page doesn't wait.
 */
export function RoadStory({ id, title, steps, car = "HATCHBACK", children }: RoadStoryProps) {
  const count = steps.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLElement>(null);
  const tripRef = useRef<HTMLDivElement>(null);
  const [reached, setReached] = useState(count);

  useEffect(() => {
    const track = trackRef.current;
    const box = boxRef.current;
    const story = storyRef.current;
    const trip = tripRef.current;
    const carBox = story?.querySelector<HTMLElement>("[data-story-car]");
    if (!track || !box || !story || !trip || !carBox || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches !== false) return;
    const wheels = carBox.querySelectorAll<SVGGElement>("[data-car-wheel]");
    const stops = [...story.querySelectorAll<HTMLElement>("[data-stop]")];

    /** The trip can be played: there is empty road at the end of the page. */
    let isLong = false;
    /** Where the story stands while the page waits, from the top of the screen. */
    let top = HEADER_PX;
    let furthest = 1;
    let frame = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;

    function drawCar() {
      const width = carBox!.offsetWidth;
      const places = [-width * 1.1, ...stops.map((stop) => stop.offsetLeft)];
      const { x, reached: now } = toCarPlace(furthest, places);
      carBox!.style.transform = `translateX(${x}px)`;
      const turn = (x / (width * WHEEL)) * (180 / Math.PI);
      wheels.forEach((wheel) => (wheel.style.transform = `rotate(${turn}deg)`));
      setReached(now);
      return now;
    }
    function setLength() {
      // Not innerHeight: on phones it changes while the address bar moves away.
      const screen = document.documentElement.clientHeight;
      // In the middle, or lower when little comes after the story: the empty road must stay below the screen.
      top = Math.max(HEADER_PX, (HEADER_PX + screen - story!.offsetHeight) / 2, screen - box!.offsetHeight);
      box!.style.top = `${top}px`;
      trip!.style.height = isLong ? `${screen * TRIP_SCREENS}px` : "";
    }

    /** Everything back to the start. Only while it is below the screen, so nobody sees it. */
    function rewind() {
      if (story!.offsetHeight > document.documentElement.clientHeight - HEADER_PX) return;
      if (isLong && furthest === 0) return;
      isLong = true;
      furthest = 0;
      setLength();
      drawCar();
    }
    /** The trip is over: without the empty road, people can scroll up as on every page. What they see stays in its place. */
    function shorten() {
      if (!isLong || furthest < 1) return;
      const before = story!.getBoundingClientRect().top;
      isLong = false;
      setLength();
      window.scrollBy({ top: story!.getBoundingClientRect().top - before, behavior: "instant" });
    }
    /** While the page waits, the browser can't scroll to the next link. So the Tab key ends the trip first. */
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab" || !isLong) return;
      furthest = 1;
      drawCar();
      shorten();
    }
    function update() {
      frame = 0;
      if (story!.getBoundingClientRect().top >= window.innerHeight) return rewind();
      if (!isLong || furthest === 1) return;
      const progress = (top - track!.getBoundingClientRect().top) / trip!.offsetHeight;
      if (progress <= furthest) return;
      furthest = Math.min(1, progress);
      // At the last stop the trip is over.
      if (drawCar() === stops.length) furthest = 1;
    }
    function onScroll() {
      frame ||= requestAnimationFrame(update);
      clearTimeout(idle);
      idle = setTimeout(shorten, IDLE_MS);
    }
    function onResize() {
      if (isLong) setLength();
      drawCar();
      onScroll();
    }

    drawCar();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown, true);
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      isLong = false;
      setLength();
      setReached(count);
    };
  }, [count]);

  return (
    // The scroll position is corrected here when the page gets shorter, so the browser must not do it as well.
    <div ref={trackRef} className="[overflow-anchor:none]">
      <div ref={boxRef} className="sticky top-16">
        <section ref={storyRef} aria-labelledby={id}>
          <div className="page-container section flex flex-col gap-6 lg:gap-8">
            <h2 id={id}>{title}</h2>
            <div>
              <div aria-hidden="true" className="relative h-15 overflow-hidden border-b-4 border-foreground/70 sm:h-21">
                <div className="absolute inset-0">
                  <Skyline size="low" />
                </div>
                {/* A place to stop above each step. */}
                <div className="absolute inset-0 flex gap-4 md:gap-8">
                  {steps.map((step, i) => (
                    <div key={step.title} data-stop="" className="flex flex-1 items-end">
                      <span className={cn("h-1 w-24 rounded-full transition-colors duration-300 sm:w-44 lg:w-54", i < reached ? "bg-primary" : "bg-foreground/30")} />
                    </div>
                  ))}
                </div>
                <div data-story-car="" className="absolute bottom-0 left-0 w-24 sm:w-44 lg:w-54">
                  <CarIllustration type={car} />
                </div>
              </div>
              <ol className="mt-6 grid gap-6 md:grid-cols-3 md:gap-8">
                {steps.map((step, i) => (
                  <li key={step.title} className={cn("flex gap-4 transition duration-500 motion-reduce:transition-none", i >= reached && "translate-y-4 opacity-0")}>
                    <span aria-hidden="true" className="tone-primary flex size-10 shrink-0 items-center justify-center rounded-full font-semibold">
                      {i + 1}
                    </span>
                    <div>
                      <h3>{step.title}</h3>
                      <p className="mt-1 text-muted-foreground">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
        {children}
      </div>
      <div ref={tripRef} aria-hidden="true" />
    </div>
  );
}

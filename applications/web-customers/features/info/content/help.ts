import type { HelpTopic } from "./types";

/** Shown on the home page too, in this order. */
export const COMMON_QUESTION_IDS = ["cab-pay", "cab-code", "hourly-price", "self-licence", "self-deposit"];

export const HELP_TOPICS: HelpTopic[] = [
  {
    title: "Cab",
    questions: [
      { id: "cab-pay", title: "When do I pay for a cab?", content: "After the trip. You see the full fare before you book, and it doesn't change." },
      { id: "cab-code", title: "What is the start code?", content: "Four digits on your trip page. Tell them to your driver when you get in. The trip starts only with the right code." },
      { id: "cab-none", title: "What if no driver is free?", content: "We tell you, and you pay nothing. You can search again at any time." },
      { id: "cab-cancel", title: "What if my driver cancels?", content: "We look for another driver at once. Your fare stays the same." },
    ],
  },
  {
    title: "Hourly, with a driver",
    questions: [
      { id: "hourly-price", title: "Why is the price an estimate?", content: "You pay for the time and distance you plan. At the end we compare them with the real ones. You get money back, or pay the difference." },
      { id: "hourly-driver", title: "When do I know my driver?", content: "At the latest 30 minutes before the start. If we find nobody, we cancel the booking and you get all your money back." },
      { id: "hourly-extend", title: "Can I keep the car longer?", content: "Yes, if the car and the driver are free. Open your booking and choose more time. You pay for it after the trip." },
    ],
  },
  {
    title: "Self-drive",
    questions: [
      { id: "self-licence", title: "What do I need?", content: "An approved driving licence. Add it in your account before you book, and bring the original when you collect the car." },
      { id: "self-deposit", title: "What happens to my deposit?", content: "We keep it while you have the car. After the inspection it goes back to you, less a small fixed part and any charges for a late return, missing fuel or damage." },
      { id: "self-fuel", title: "Who pays for fuel?", content: "You do. Bring the car back with as much fuel as it had when you collected it." },
      { id: "self-late", title: "What if I bring the car back late?", content: "Please return it as soon as you can, because somebody else may be waiting. A late return is charged from your deposit." },
    ],
  },
  {
    title: "Payments",
    questions: [
      { id: "pay-unclear", title: "My payment is still processing. Should I pay again?", content: "No. Wait until the page shows the result. We keep your booking until we know it." },
      { id: "pay-refund", title: "Where do I see my refunds?", content: "On the Payments page of your account, together with every payment and deposit." },
    ],
  },
];

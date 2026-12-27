import type { Policy } from "./types";

export const TERMS: Policy = {
  title: "Terms & Conditions",
  intro: "The rules for using this website and our cars.",
  sections: [
    { title: "Your account", paragraphs: ["Use your own name, email and phone number. Keep your password to yourself.", "You are responsible for bookings made with your account."] },
    { title: "Bookings and prices", paragraphs: ["You see the full price before you book. A price is kept for a few minutes. After that, please search again.", "A cab is paid after the trip. Hourly and self-drive bookings are paid before the start, and we keep the car for a few minutes while you pay."] },
    { title: "Trips with a driver", paragraphs: ["Tell the driver your start code only when you are at the right car.", "For an hourly booking, the final price uses the real time and distance."] },
    { title: "Self-drive cars", paragraphs: ["Only a person with an approved driving licence may drive the car.", "You pay for fuel. Late returns, missing fuel and damage are charged from the deposit. The charges are never higher than the deposit."] },
  ],
};

export const PRIVACY: Policy = {
  title: "Privacy Policy",
  intro: "What this demo knows about you, and where it is kept.",
  sections: [
    { title: "Where your data is", paragraphs: ["This is a demo without a server of its own. Your name, email, phone number and bookings are saved only in this browser.", "Nobody else can see them, unless they use the same browser."] },
    { title: "What we never save", paragraphs: ["Passwords are not saved. There are no real payments, so we never ask for card details.", "When you add a driving licence, we keep only the name of the file. The file itself doesn't leave your device."] },
    { title: "Messages", paragraphs: ["The demo sends no emails and no SMS. Your choices are saved so you can see how the page works."] },
    { title: "How to delete your data", paragraphs: ["Clear the data of this website in your browser settings. Everything is gone after that."] },
  ],
};

export const CANCELLATION: Policy = {
  title: "Cancellation policy",
  intro: "When you can cancel, and how much you get back.",
  sections: [
    { title: "Cab", paragraphs: ["You can cancel for free until the trip starts. You pay after the trip, so there is nothing to give back."] },
    { title: "Hourly, with a driver", paragraphs: ["You can cancel until the trip starts, and you get everything back.", "If we can't find a driver, we cancel the booking and you get everything back too."] },
    { title: "Self-drive", paragraphs: ["You can cancel until you collect the car. You get the rental and the deposit back.", "If you never collect the car, we keep the rental price. You get the whole deposit back."] },
    { title: "While a payment is processing", paragraphs: ["You can't cancel until we know the result of the payment. Please wait a moment and try again."] },
    { title: "How to cancel", paragraphs: ["Open the booking and choose to cancel it. You see how much you get back before you confirm."] },
  ],
};

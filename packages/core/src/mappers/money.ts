/** The one place where paise become rupees. */
export function paiseToRupees(paise: number): number {
  return paise / 100;
}

/** Whole rupees have no decimals, other amounts always have two: ₹95 and ₹426.30, like the Price component. */
const RUPEES = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", trailingZeroDisplay: "stripIfInteger" });

/** For amounts inside a sentence or on a button. Use the Price component everywhere else. */
export const formatRupees = (rupees: number): string => RUPEES.format(rupees);
export const formatPaise = (paise: number): string => formatRupees(paiseToRupees(paise));

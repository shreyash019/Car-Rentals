/** The one place where paise become rupees. */
export function paiseToRupees(paise: number): number {
  return paise / 100;
}

/** Whole rupees have no decimals, other amounts always have two: ₹95 and ₹426.30, like the Price component. */
const RUPEES = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", trailingZeroDisplay: "stripIfInteger" });

/** For amounts inside a sentence or on a button. Use the Price component everywhere else. */
export const formatRupees = (rupees: number): string => RUPEES.format(rupees);
export const formatPaise = (paise: number): string => formatRupees(paiseToRupees(paise));

const SHORT_UNITS = [[1e7, "Cr"], [1e5, "L"], [1e3, "K"]] as const;

/** For small places such as the bars of a chart: ₹950, ₹4.3K, ₹12K and ₹1.2L. The exact amount must be close by. */
export function formatRupeesShort(rupees: number): string {
  for (const [size, unit] of SHORT_UNITS) {
    const value = rupees / size;
    if (value >= 1) return `₹${Number(value.toFixed(value < 10 ? 1 : 0))}${unit}`;
  }
  return `₹${Math.round(rupees)}`;
}

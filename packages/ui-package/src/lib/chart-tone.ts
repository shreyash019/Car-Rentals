/**
 * Colors for charts, checked for color blindness and contrast in light and dark mode. Use them in this order.
 * Gold isn't here: it is too weak on white.
 */
export const CHART_TONE = {
  primary: "bg-primary",
  callout: "bg-callout",
  highlight: "bg-highlight",
  neutral: "bg-muted-foreground",
} as const;
export type ChartTone = keyof typeof CHART_TONE;

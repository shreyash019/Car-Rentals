import {
  cabSearchSchema,
  hourlySearchSchema,
  selfDriveSearchSchema,
  type CabSearch,
  type CabSearchForm,
  type HourlySearch,
  type HourlySearchForm,
  type SearchAgain,
  type SelfDriveSearch,
  type SelfDriveSearchForm,
} from "@car-rentals/core";

type FormValues = Record<string, string>;

export type SearchMode<Form extends FormValues, Search> = {
  /** Page with the results. */
  path: string;
  /** Form before anyone has typed. Its keys are also the names in the link. */
  empty: Form;
  parse: (form: Form) => Search | undefined;
};

export const CAB_MODE: SearchMode<CabSearchForm, CabSearch> = {
  path: "/cab",
  empty: { pickup: "", drop: "" },
  parse: (form) => cabSearchSchema.safeParse(form).data,
};

export const HOURLY_MODE: SearchMode<HourlySearchForm, HourlySearch> = {
  path: "/hourly",
  empty: { pickup: "", start: "", minutes: "240", km: "40" },
  parse: (form) => hourlySearchSchema.safeParse(form).data,
};

export const SELF_DRIVE_MODE: SearchMode<SelfDriveSearchForm, SelfDriveSearch> = {
  path: "/self-drive",
  empty: { centre: "", start: "", end: "" },
  parse: (form) => selfDriveSearchSchema.safeParse(form).data,
};

type Params = { get: (name: string) => string | null };

/** Search from the link. Anything missing keeps its first value. */
export function readForm<Form extends FormValues>(params: Params, empty: Form): Form {
  return Object.keys(empty).reduce((form, name) => ({ ...form, [name]: params.get(name) ?? empty[name] }), empty);
}

/** Link to the results. Empty values are left out. */
export function toSearchHref(path: string, search: Record<string, string | number>): string {
  const entries = Object.entries(search).filter(([, value]) => value !== "");
  const query = new URLSearchParams(entries.map(([name, value]) => [name, String(value)])).toString();
  return query ? `${path}?${query}` : path;
}

const PATHS: Record<SearchAgain["mode"], string> = { CAB: CAB_MODE.path, HOURLY: HOURLY_MODE.path, SELF_DRIVE: SELF_DRIVE_MODE.path };

/** Link to the results of the search that led to a booking. */
export const toSearchAgainHref = ({ mode, form }: SearchAgain) => toSearchHref(PATHS[mode], form);

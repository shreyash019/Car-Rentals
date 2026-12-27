import { toSearchHref } from "@car-rentals/web-kit/links";
import {
  cabSearchSchema,
  hourlySearchSchema,
  selfDriveSearchSchema,
  type CabSearch,
  type CarFilterName,
  type CarSearch,
  type CabSearchForm,
  type HourlySearch,
  type HourlySearchForm,
  type SearchAgain,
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

export const SELF_DRIVE_MODE: SearchMode<SelfDriveSearchForm, CarSearch> = {
  path: "/self-drive",
  empty: { centre: "", start: "", end: "" },
  // Without times, a link can still choose a centre.
  parse: (form) => (form.start || form.end ? selfDriveSearchSchema.safeParse(form).data : { centre: form.centre }),
};

export const toCarPath = (vehicleId: string) => `${SELF_DRIVE_MODE.path}/${vehicleId}`;

/** Filters of the car list. The keys are also the names in the link. */
export const NO_FILTERS: Record<CarFilterName, string> = { type: "", gearbox: "", fuel: "", seats: "", sort: "" };

type Params = { get: (name: string) => string | null };

/** Search from the link. Anything missing keeps its first value. */
export function readForm<Form extends FormValues>(params: Params, empty: Form): Form {
  return Object.keys(empty).reduce((form, name) => ({ ...form, [name]: params.get(name) ?? empty[name] }), empty);
}

const PATHS: Record<SearchAgain["mode"], string> = { CAB: CAB_MODE.path, HOURLY: HOURLY_MODE.path, SELF_DRIVE: SELF_DRIVE_MODE.path };

/** Link to the results of the search that led to a booking. */
export const toSearchAgainHref = ({ mode, form }: SearchAgain) => toSearchHref(PATHS[mode], form);

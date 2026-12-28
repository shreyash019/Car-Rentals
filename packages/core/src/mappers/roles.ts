import type { Role } from "@car-rentals/contracts";

export type RoleView = { title: string; isReader: boolean; duties: string[] };
/** One thing that happens on the site: who starts it, and who finishes it. */
export type TaskView = { what: string; first: string; then: string };
export type RolesView = { roles: RoleView[]; tasks: TaskView[] };

const ROLES: { role: Role; title: string; duties: string[] }[] = [
  {
    role: "PARTNER",
    title: "Partner",
    duties: ["Owns the cars, and adds cars and drivers", "Sends their papers for a check", "Sets the self-drive price of each car", "Blocks days on which a car isn't free"],
  },
  {
    role: "DRIVER",
    title: "Driver",
    duties: ["Drives for one partner, who creates the account", "Can send the driving licence, just like the partner", "Goes online, and says yes or no to trips", "Starts and finishes each trip"],
  },
  {
    role: "ADMIN",
    title: "Admin (our team)",
    duties: ["Checks partners, cars, drivers and licences, and approves them or says what to change", "Can block a partner, a driver or a customer", "Sets the cab and hourly prices", "Answers problems, and can cancel a booking"],
  },
  {
    role: "CENTRE_STAFF",
    title: "Centre staff (our team)",
    duties: ["Gets self-drive cars ready", "Hands them over, after a look at the original licence", "Takes them back and inspects them"],
  },
];

const TASKS: TaskView[] = [
  { what: "New partner", first: "The partner signs up and sends the papers", then: "An admin approves" },
  { what: "New car", first: "The partner adds it and sends the papers", then: "An admin approves" },
  { what: "New driver", first: "The partner adds the driver. Either of them sends the licence", then: "An admin approves" },
  { what: "Licence of a customer", first: "The customer sends it", then: "An admin approves" },
  { what: "Cab and hourly prices", first: "An admin sets them", then: "They count for new bookings" },
  { what: "Self-drive price", first: "The partner sets it for each car", then: "It counts for new bookings" },
  { what: "Handover and return", first: "Centre staff hand the car over", then: "Centre staff take it back and inspect it" },
];

/** Who does what. The reader's own role comes first. */
export function toRolesView(reader?: Role): RolesView {
  const roles = ROLES.map(({ role, ...view }) => ({ ...view, isReader: role === reader }));
  return { roles: [...roles.filter((r) => r.isReader), ...roles.filter((r) => !r.isReader)], tasks: TASKS };
}

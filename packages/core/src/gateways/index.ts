import type {
  AdminBooking,
  AdminBookingDetails,
  AdminCheck,
  AdminCustomer,
  AdminDeposit,
  AdminDriver,
  AdminPartner,
  AdminPayment,
  AdminSupportRequest,
  AdminVehicle,
  AnswerRequest,
  AuditEntry,
  BlockedTime,
  BlockTime,
  Booking,
  BookingDetails,
  BookingListQuery,
  CabBooking,
  CabQuote,
  CabQuoteRequest,
  CancelForCustomer,
  Centre,
  CentreInput,
  CheckSubject,
  CreateBooking,
  DecideCheck,
  Deposit,
  DeskBooking,
  DeskBookingDetails,
  DocumentRecord,
  DriverAccount,
  DriverEarnings,
  DriverHome,
  DriverInput,
  DriverPosition,
  DriverTrip,
  DriverTripDetails,
  Earnings,
  ExtendBooking,
  Extension,
  FinishTrip,
  HandOver,
  HourlyBooking,
  HourlyQuote,
  HourlyQuoteRequest,
  InspectCar,
  Login,
  MarkRead,
  Notification,
  NotificationPreferences,
  Offer,
  OfferInput,
  PartnerAccount,
  PartnerBooking,
  PartnerBookingDetails,
  PartnerDriver,
  PartnerVehicle,
  Payment,
  PaymentRecord,
  PlatformEarnings,
  PlaceOption,
  Rates,
  RateTrip,
  RefuseHandover,
  Register,
  ReportProblem,
  RequestPasswordReset,
  ResetPassword,
  SaveDocument,
  SaveLicence,
  SaveRates,
  SelfDriveBooking,
  SelfDriveQuote,
  SelfDriveQuoteRequest,
  SetBlocked,
  SetOnline,
  StartTrip,
  SubmitLicence,
  SupportReply,
  SupportRequest,
  TakeBack,
  TimeRange,
  TripLocation,
  TripRoute,
  UpdateBusiness,
  UpdateDriver,
  UpdateProfile,
  User,
  Vehicle,
  VehicleAvailability,
  VehicleInput,
  VehicleSearch,
  Verification,
  VerifyCode,
} from "@car-rentals/contracts";
import type { GatewayError } from "../error";

// Rules for every gateway:
// - It fails only with a GatewayError.
// - `idempotencyKey`: send the same key when retrying the same action. The action then happens once.

export interface SessionGateway {
  /** null when nobody is logged in. */
  getCurrentUser(): Promise<User | null>;
  login(input: Login): Promise<User>;
  logout(): Promise<void>;
  /** Sends a code. The account exists only after `verifyRegistration`. */
  register(input: Register): Promise<Verification>;
  /** Creates the account and logs in. */
  verifyRegistration(input: VerifyCode): Promise<User>;
  /** Answers the same way for unknown emails, so nobody can find out who has an account. */
  requestPasswordReset(input: RequestPasswordReset): Promise<Verification>;
  resetPassword(input: ResetPassword): Promise<void>;
  resendCode(verificationId: string): Promise<Verification>;
  /** Changes the current user. */
  updateProfile(input: UpdateProfile): Promise<User>;
}

/** Works without login. */
export interface PlaceGateway {
  listPlaces(): Promise<PlaceOption[]>;
}

/** Works without login. */
export interface FleetGateway {
  listCentres(): Promise<Centre[]>;
  getCentre(centreId: string): Promise<Centre>;
  searchVehicles(search: VehicleSearch): Promise<Vehicle[]>;
  getVehicle(vehicleId: string): Promise<Vehicle>;
  /** When this car is taken from now on, earliest first. It never says by whom. */
  getBusyTimes(vehicleId: string): Promise<TimeRange[]>;
}

export interface DocumentGateway {
  /** Driving licence of the current customer. null when none was sent. */
  getLicence(): Promise<DocumentRecord | null>;
  /** Fails with INVALID_STATE while one is being checked, or when one is approved. */
  submitLicence(input: SubmitLicence, idempotencyKey: string): Promise<DocumentRecord>;
}

// Prices can be seen without login. Booking needs a customer.

export interface CabGateway {
  getQuotes(request: CabQuoteRequest): Promise<CabQuote[]>;
  /** The way for the map. It doesn't change a price. */
  getRoute(request: CabQuoteRequest): Promise<TripRoute>;
  /** The same quote again, with the same price. Fails with QUOTE_EXPIRED when it is too old. */
  getQuote(quoteId: string): Promise<CabQuote>;
  createBooking(input: CreateBooking, idempotencyKey: string): Promise<CabBooking>;
}

export interface HourlyGateway {
  /** One quote for each vehicle type that has a free car. */
  getQuotes(request: HourlyQuoteRequest): Promise<HourlyQuote[]>;
  createBooking(input: CreateBooking, idempotencyKey: string): Promise<HourlyBooking>;
  /** Fails with EXTENSION_UNAVAILABLE when the car or the driver isn't free. */
  previewExtension(bookingId: string, input: ExtendBooking): Promise<Extension>;
  /** From the payment until the trip ends. The extra time is paid with the final bill. */
  extendBooking(bookingId: string, input: ExtendBooking, idempotencyKey: string): Promise<HourlyBooking>;
}

export interface SelfDriveGateway {
  /** Fails with VEHICLE_UNAVAILABLE when the car is taken, and with CENTRE_CLOSED outside opening hours. */
  getQuote(request: SelfDriveQuoteRequest): Promise<SelfDriveQuote>;
  /** Fails with LICENCE_NOT_APPROVED without an approved driving licence. */
  createBooking(input: CreateBooking, idempotencyKey: string): Promise<SelfDriveBooking>;
}

export interface BookingGateway {
  /** Bookings the current user may see, newest first. */
  listBookings(query: BookingListQuery): Promise<Booking[]>;
  getBooking(bookingId: string): Promise<BookingDetails>;
  cancelBooking(bookingId: string, idempotencyKey: string): Promise<BookingDetails>;
  /** Once per finished trip with a driver. */
  rateTrip(bookingId: string, input: RateTrip, idempotencyKey: string): Promise<BookingDetails>;
}

export interface TrackingGateway {
  /** null when no car is on its way. */
  getLocation(bookingId: string): Promise<TripLocation | null>;
  /**
   * Sends the last known position at once, then new ones as they come. Nothing comes while no car is on its way.
   * After a retryable error it keeps trying. Returns a function that stops everything.
   */
  subscribe(bookingId: string, onUpdate: (position: DriverPosition) => void, onError: (error: GatewayError) => void): () => void;
}

export interface PaymentGateway {
  /**
   * Pays what is open now: the booking, or the difference after an hourly trip.
   * A declined payment is returned as FAILED, not thrown. An unclear one is PROCESSING.
   */
  pay(bookingId: string, idempotencyKey: string): Promise<Payment>;
  getPayment(paymentId: string): Promise<Payment>;
  /** Every payment the current user may see, newest first. */
  listPayments(): Promise<PaymentRecord[]>;
}

/** Messages for the current customer. */
export interface NotificationGateway {
  /** Newest first. */
  listNotifications(): Promise<Notification[]>;
  /** Doing it twice changes nothing. Messages of other people are ignored. */
  markRead(input: MarkRead): Promise<void>;
  getPreferences(): Promise<NotificationPreferences>;
  savePreferences(input: NotificationPreferences): Promise<NotificationPreferences>;
}

/** Problems of the current customer. */
export interface SupportGateway {
  /** Latest change first. */
  listRequests(): Promise<SupportRequest[]>;
  getRequest(requestId: string): Promise<SupportRequest>;
  /** `bookingId` must be a booking of the customer. */
  report(input: ReportProblem, idempotencyKey: string): Promise<SupportRequest>;
  /** Opens an answered problem again. Fails with INVALID_STATE when it is closed. */
  reply(requestId: string, input: SupportReply, idempotencyKey: string): Promise<SupportRequest>;
  /** The problem is solved. Doing it twice changes nothing. */
  close(requestId: string): Promise<SupportRequest>;
}

/** Works without login. */
export interface InfoGateway {
  getRates(): Promise<Rates>;
  /** Only offers that haven't ended. */
  listOffers(): Promise<Offer[]>;
}

// The partner gateways need a partner. Everything is about their own business:
// something of another partner fails with NOT_FOUND.

export interface PartnerGateway {
  getAccount(): Promise<PartnerAccount>;
  /** Fails with INVALID_STATE during a check. After the approval, the name of the business can't change. */
  updateBusiness(input: UpdateBusiness): Promise<PartnerAccount>;
  /** Papers of the business, a driver or a car. Fails with INVALID_STATE during a check and after the approval. */
  saveDocument(input: SaveDocument): Promise<DocumentRecord>;
  /** All papers must be there. Sending it again while it waits changes nothing. */
  submitForCheck(subject: CheckSubject): Promise<void>;
}

export interface PartnerVehicleGateway {
  /** Newest first. */
  listVehicles(): Promise<PartnerVehicle[]>;
  getVehicle(vehicleId: string): Promise<PartnerVehicle>;
  /** Fails with PLATE_TAKEN when a car with this number plate exists. */
  createVehicle(input: VehicleInput, idempotencyKey: string): Promise<PartnerVehicle>;
  /** Fails with INVALID_STATE during a check. After the approval, only the daily price can change. Bookings keep their price. */
  updateVehicle(vehicleId: string, input: VehicleInput): Promise<PartnerVehicle>;
  getAvailability(vehicleId: string): Promise<VehicleAvailability>;
  /** Whole days in the city, from today. Fails with DATES_UNAVAILABLE when the car is taken. The same days again return the first block. */
  blockTime(input: BlockTime): Promise<BlockedTime>;
  /** Doing it twice changes nothing. */
  unblockTime(blockId: string): Promise<void>;
}

export interface PartnerDriverGateway {
  /** Newest first. */
  listDrivers(): Promise<PartnerDriver[]>;
  getDriver(driverId: string): Promise<PartnerDriver>;
  /** Also creates the account of the driver. Fails with ACCOUNT_EXISTS when the email is used. */
  createDriver(input: DriverInput, idempotencyKey: string): Promise<PartnerDriver>;
  /** Fails with INVALID_STATE during a check. After the approval, only the phone can change. */
  updateDriver(driverId: string, input: UpdateDriver): Promise<PartnerDriver>;
}

export interface PartnerWorkGateway {
  /** Paid bookings of the partner's cars, latest start first. */
  listBookings(): Promise<PartnerBooking[]>;
  getBooking(bookingId: string): Promise<PartnerBookingDetails>;
  getEarnings(): Promise<Earnings>;
}

// The driver gateways need a driver. A trip of another driver fails with NOT_FOUND.

export interface DriverGateway {
  getAccount(): Promise<DriverAccount>;
  /** Fails with INVALID_STATE until the driver is approved. Going offline says no to an open request and keeps the trips. */
  setOnline(input: SetOnline): Promise<DriverAccount>;
  /** Fails with INVALID_STATE during a check and after the approval. */
  saveLicence(input: SaveLicence): Promise<DriverAccount>;
  /** Sending it again while it waits changes nothing. */
  submitForCheck(): Promise<void>;
}

/** `arrive`, `start` and `finish` name the new state, so doing them twice changes nothing. */
export interface DriverTripGateway {
  getHome(): Promise<DriverHome>;
  /** Fails with REQUEST_CLOSED when the time was up. The trip, or null after a no. The same answer again returns the same. */
  answerRequest(bookingId: string, input: AnswerRequest): Promise<DriverTrip | null>;
  /** Every trip of the driver, latest start first. */
  listTrips(): Promise<DriverTrip[]>;
  getTrip(bookingId: string): Promise<DriverTripDetails>;
  /** Only for a cab. */
  arrive(bookingId: string): Promise<DriverTripDetails>;
  /** Fails with INVALID_CODE when the start code is wrong. */
  start(bookingId: string, input: StartTrip): Promise<DriverTripDetails>;
  finish(bookingId: string, input: FinishTrip): Promise<DriverTripDetails>;
  /** Before the start. Another driver is looked for, and this one isn't asked again. */
  cancel(bookingId: string, idempotencyKey: string): Promise<void>;
  getEarnings(): Promise<DriverEarnings>;
}

// The admin gateways need an admin. Every change is written to the history in the same step.
// Where there is no idempotency key, the request names the result, so doing it twice changes nothing.

export interface AdminCheckGateway {
  /** Everything that waits for an answer, the longest wait first. */
  listChecks(): Promise<AdminCheck[]>;
  /** Also when it is already decided. */
  getCheck(checkId: string): Promise<AdminCheck>;
  /** Fails with INVALID_STATE when it wasn't sent, or was decided the other way. */
  decide(checkId: string, input: DecideCheck): Promise<AdminCheck>;
}

export interface AdminPeopleGateway {
  /** Every list has the newest first. */
  listPartners(): Promise<AdminPartner[]>;
  getPartner(partnerId: string): Promise<AdminPartner>;
  listDrivers(): Promise<AdminDriver[]>;
  getDriver(driverId: string): Promise<AdminDriver>;
  listVehicles(): Promise<AdminVehicle[]>;
  getVehicle(vehicleId: string): Promise<AdminVehicle>;
  listCustomers(): Promise<AdminCustomer[]>;
  getCustomer(customerId: string): Promise<AdminCustomer>;
  /** Stops new bookings and trips. What is already booked stays. */
  setBlocked(input: SetBlocked): Promise<void>;
}

export interface AdminBookingGateway {
  /** Newest first. */
  listBookings(): Promise<AdminBooking[]>;
  getBooking(bookingId: string): Promise<AdminBookingDetails>;
  /** Before the start, with everything paid back. Fails with INVALID_STATE later, or while a payment is processing. */
  cancelBooking(bookingId: string, input: CancelForCustomer, idempotencyKey: string): Promise<AdminBookingDetails>;
  /** Newest first. */
  listPayments(): Promise<AdminPayment[]>;
  /** Latest change first. */
  listDeposits(): Promise<AdminDeposit[]>;
  /** What the platform earned, still has to pay and still has to get. */
  getEarnings(): Promise<PlatformEarnings>;
}

export interface AdminSettingsGateway {
  /** For new prices only. Every rate is at least ₹1. */
  saveRates(input: SaveRates): Promise<Rates>;
  /** Bookings that exist keep their times. */
  saveCentre(centreId: string, input: CentreInput): Promise<Centre>;
  /** Also those that have ended. Newest first. */
  listOffers(): Promise<Offer[]>;
  /** Fails with OFFER_CODE_TAKEN when the code was ever used. */
  createOffer(input: OfferInput, idempotencyKey: string): Promise<Offer>;
  endOffer(offerId: string): Promise<Offer>;
}

export interface AdminSupportGateway {
  /** Latest change first. */
  listRequests(): Promise<AdminSupportRequest[]>;
  getRequest(requestId: string): Promise<AdminSupportRequest>;
  /** Fails with INVALID_STATE when it is closed. */
  answer(requestId: string, input: SupportReply, idempotencyKey: string): Promise<AdminSupportRequest>;
  close(requestId: string): Promise<AdminSupportRequest>;
}

/** What admins and centre staff did, newest first. It can only be read. */
export interface AdminAuditGateway {
  listEntries(): Promise<AuditEntry[]>;
}

/**
 * Needs centre staff. A booking of another centre fails with NOT_FOUND. Every change is written to the history in the same step.
 * `markReady`, `handOver` and `takeBack` name the new state, so doing them twice changes nothing.
 */
export interface CentreDeskGateway {
  /** Every rental that still needs the centre, earliest start first. */
  listBookings(): Promise<DeskBooking[]>;
  /** Also when it is finished or cancelled. */
  getBooking(bookingId: string): Promise<DeskBookingDetails>;
  /** Fails with INVALID_STATE while another customer has the car. */
  markReady(bookingId: string): Promise<DeskBookingDetails>;
  /** Not before `handoverFrom`. Fails with LICENCE_NOT_APPROVED when an admin hasn't approved the licence. */
  handOver(bookingId: string, input: HandOver): Promise<DeskBookingDetails>;
  /** The customer can't have the car. The booking is cancelled, and everything is paid back. */
  refuse(bookingId: string, input: RefuseHandover, idempotencyKey: string): Promise<DeskBookingDetails>;
  /** Fails with VALIDATION_FAILED when the km are lower than at the handover. */
  takeBack(bookingId: string, input: TakeBack): Promise<DeskBookingDetails>;
  /** The deposit as it would be after this inspection. Nothing has changed yet. */
  previewInspection(bookingId: string, input: InspectCar): Promise<Deposit>;
  /** Sets the charges and starts the refund of the rest. It can't be changed later. */
  inspect(bookingId: string, input: InspectCar, idempotencyKey: string): Promise<DeskBookingDetails>;
}

export type Gateways = {
  session: SessionGateway;
  places: PlaceGateway;
  fleet: FleetGateway;
  documents: DocumentGateway;
  cab: CabGateway;
  hourly: HourlyGateway;
  selfDrive: SelfDriveGateway;
  bookings: BookingGateway;
  tracking: TrackingGateway;
  payments: PaymentGateway;
  notifications: NotificationGateway;
  info: InfoGateway;
  partner: PartnerGateway;
  partnerVehicles: PartnerVehicleGateway;
  partnerDrivers: PartnerDriverGateway;
  partnerWork: PartnerWorkGateway;
  driver: DriverGateway;
  driverTrips: DriverTripGateway;
  support: SupportGateway;
  adminChecks: AdminCheckGateway;
  adminPeople: AdminPeopleGateway;
  adminBookings: AdminBookingGateway;
  adminSettings: AdminSettingsGateway;
  adminSupport: AdminSupportGateway;
  adminAudit: AdminAuditGateway;
  centreDesk: CentreDeskGateway;
};

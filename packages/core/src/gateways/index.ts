import type {
  Booking,
  BookingDetails,
  BookingListQuery,
  CabBooking,
  CabQuote,
  CabQuoteRequest,
  Centre,
  CreateBooking,
  ExtendBooking,
  Extension,
  HourlyBooking,
  HourlyQuote,
  HourlyQuoteRequest,
  Login,
  Payment,
  PlaceOption,
  RateTrip,
  Register,
  RequestPasswordReset,
  ResetPassword,
  SelfDriveBooking,
  SelfDriveQuote,
  SelfDriveQuoteRequest,
  TripLocation,
  User,
  Vehicle,
  VehicleSearch,
  Verification,
  VerifyCode,
} from "@car-rentals/contracts";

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
}

// Prices can be seen without login. Booking needs a customer.

export interface CabGateway {
  getQuotes(request: CabQuoteRequest): Promise<CabQuote[]>;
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
  getQuote(request: SelfDriveQuoteRequest): Promise<SelfDriveQuote>;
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
}

export interface PaymentGateway {
  /**
   * Pays what is open now: the booking, or the difference after an hourly trip.
   * A declined payment is returned as FAILED, not thrown. An unclear one is PROCESSING.
   */
  pay(bookingId: string, idempotencyKey: string): Promise<Payment>;
  getPayment(paymentId: string): Promise<Payment>;
}

export type Gateways = {
  session: SessionGateway;
  places: PlaceGateway;
  fleet: FleetGateway;
  cab: CabGateway;
  hourly: HourlyGateway;
  selfDrive: SelfDriveGateway;
  bookings: BookingGateway;
  tracking: TrackingGateway;
  payments: PaymentGateway;
};

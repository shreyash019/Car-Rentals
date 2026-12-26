import type {
  Booking,
  BookingDetails,
  BookingListQuery,
  CabBooking,
  CabQuote,
  CabQuoteRequest,
  Centre,
  CreateBooking,
  HourlyBooking,
  HourlyQuote,
  HourlyQuoteRequest,
  Login,
  Payment,
  PlaceOption,
  Register,
  RequestPasswordReset,
  ResetPassword,
  SelfDriveBooking,
  SelfDriveQuote,
  SelfDriveQuoteRequest,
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
  createBooking(input: CreateBooking, idempotencyKey: string): Promise<CabBooking>;
}

export interface HourlyGateway {
  /** One quote for each vehicle type that has a free car. */
  getQuotes(request: HourlyQuoteRequest): Promise<HourlyQuote[]>;
  createBooking(input: CreateBooking, idempotencyKey: string): Promise<HourlyBooking>;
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
}

export interface PaymentGateway {
  /** A declined payment is returned as FAILED, not thrown. An unclear one is PROCESSING. */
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
  payments: PaymentGateway;
};

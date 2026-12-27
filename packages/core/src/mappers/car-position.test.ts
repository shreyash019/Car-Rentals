import { describe, expect, it } from "vitest";
import { toCarPositionView, toLastSeen } from "./car-position";

const POSITION = { bookingId: "b", latitude: 28.6, longitude: 77.2, heading: 90, recordedAt: "2027-01-10T06:00:00.000Z", sequence: 3, remainingMetres: 3420, etaMinutes: 5 };
const at = (seconds: number) => new Date(Date.parse(POSITION.recordedAt) + seconds * 1000);

describe("position of the car", () => {
  it("says how far it is and when it arrives", () => {
    expect(toCarPositionView(POSITION)).toMatchObject({ lat: 28.6, lng: 77.2, eta: "Arrives in about 5 min", remaining: "3.4 km to go" });
    expect(toCarPositionView({ ...POSITION, remainingMetres: 846 }).remaining).toBe("850 m to go");
    expect(toCarPositionView({ ...POSITION, remainingMetres: 120, etaMinutes: 1 }).eta).toBe("Arriving now");
  });

  it("says nothing about the way while the car waits", () => {
    expect(toCarPositionView({ ...POSITION, remainingMetres: 0, etaMinutes: 0 })).toMatchObject({ eta: undefined, remaining: undefined });
  });

  it("says when it was last seen, but only after 20 seconds", () => {
    expect(toLastSeen(POSITION.recordedAt, at(19))).toBeUndefined();
    expect(toLastSeen(POSITION.recordedAt, at(20))).toBe("Last seen 20 seconds ago");
    expect(toLastSeen(POSITION.recordedAt, at(185))).toBe("Last seen 3 minutes ago");
  });
});

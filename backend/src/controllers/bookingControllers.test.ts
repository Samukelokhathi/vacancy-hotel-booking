import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../services/bookingService.js", () => ({ countBookedRooms: vi.fn(), createBooking: vi.fn() }));
vi.mock("../services/roomService.js", () => ({ findRoomById: vi.fn() }));
import * as booking from "../services/bookingService.js";
import * as rooms from "../services/roomService.js";
import { addBooking } from "./bookingControllers.js";
const response = () => { const res: any = {}; res.status = vi.fn(() => res); res.json = vi.fn(() => res); return res; };
const future = () => { const start = new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10); const end = new Date(Date.now() + 86400000 * 6).toISOString().slice(0, 10); return { start, end }; };
describe("addBooking validation", () => {
  beforeEach(() => vi.clearAllMocks());
  it("rejects missing fields", async () => { const res = response(); await addBooking({ body: {}, user: { id: 2 } } as any, res); expect(res.status).toHaveBeenCalledWith(400); });
  it("rejects a past check-in and checkout before check-in", async () => {
    const past = new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10);
    const future = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
    const first = response();
    await addBooking({ body: { roomId: 4, checkIn: past, checkOut: future, numberOfRooms: 1, guests: 1 }, user: { id: 2 } } as any, first);
    expect(first.status).toHaveBeenCalledWith(400);
    const second = response();
    await addBooking({ body: { roomId: 4, checkIn: future, checkOut: future, numberOfRooms: 1, guests: 1 }, user: { id: 2 } } as any, second);
    expect(second.status).toHaveBeenCalledWith(400);
  });
  it("rejects too many guests", async () => { vi.mocked(rooms.findRoomById).mockResolvedValueOnce({ id: 4, capacity: 2, quantity: 4 } as any); const d = future(); const res = response(); await addBooking({ body: { roomId: 4, checkIn: d.start, checkOut: d.end, numberOfRooms: 1, guests: 3 }, user: { id: 2 } } as any, res); expect(res.status).toHaveBeenCalledWith(400); });
  it("returns 409 when rooms are unavailable", async () => { vi.mocked(rooms.findRoomById).mockResolvedValueOnce({ id: 4, capacity: 2, quantity: 2 } as any); vi.mocked(booking.countBookedRooms).mockResolvedValueOnce(2); const d = future(); const res = response(); await addBooking({ body: { roomId: 4, checkIn: d.start, checkOut: d.end, numberOfRooms: 1, guests: 2 }, user: { id: 2 } } as any, res); expect(res.status).toHaveBeenCalledWith(409); });
});

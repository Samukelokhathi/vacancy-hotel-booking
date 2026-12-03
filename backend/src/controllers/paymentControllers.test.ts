import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../services/bookingService.js", () => ({ findBookingById: vi.fn() }));
vi.mock("../services/roomService.js", () => ({ findRoomById: vi.fn() }));
vi.mock("../services/paymentServices.js", () => ({ createPayment: vi.fn(), findPaymentByReference: vi.fn(), markPaymentSuccess: vi.fn(), markPaymentFailed: vi.fn() }));
vi.mock("../config/paystack.js", () => ({ CURRENCY: "ZAR", PaystackError: class extends Error {}, initializeTransaction: vi.fn(), verifyTransaction: vi.fn() }));
import * as booking from "../services/bookingService.js";
import * as room from "../services/roomService.js";
import * as payment from "../services/paymentServices.js";
import { initializeTransaction, verifyTransaction } from "../config/paystack.js";
import { initializePayment, verifyPayment } from "./paymentControllers.js";
const response = () => { const res: any = {}; res.status = vi.fn(() => res); res.json = vi.fn(() => res); return res; };
describe("payment controllers", () => {
  beforeEach(() => { vi.clearAllMocks(); process.env.PAYSTACK_SECRET_KEY = "secret"; process.env.FRONTEND_URL = "http://localhost:5173"; });
  it("calculates the payment amount from the saved booking and room", async () => {
    vi.mocked(booking.findBookingById).mockResolvedValueOnce({ id: 8, userId: 2, roomId: 5, checkIn: "2026-12-10", checkOut: "2026-12-12", numberOfRooms: 2, status: "pending", paid: false } as any);
    vi.mocked(room.findRoomById).mockResolvedValueOnce({ id: 5, pricePerNight: 1200 } as any);
    vi.mocked(initializeTransaction).mockResolvedValueOnce({ authorization_url: "https://pay.test" } as any);
    const res = response(); await initializePayment({ body: { bookingId: 8, amount: 1 }, user: { id: 2, email: "g@example.com" } } as any, res);
    expect(vi.mocked(initializeTransaction).mock.calls[0][0].amount).toBe(480000);
    expect(vi.mocked(payment.createPayment).mock.calls[0][0].amount).toBe(4800);
  });
  it("rejects a booking owned by another user", async () => { vi.mocked(booking.findBookingById).mockResolvedValueOnce({ id: 8, userId: 9 } as any); const res = response(); await initializePayment({ body: { bookingId: 8 }, user: { id: 2 } } as any, res); expect(res.status).toHaveBeenCalledWith(403); });
  it("returns an already successful payment without verifying it again", async () => { vi.mocked(payment.findPaymentByReference).mockResolvedValueOnce({ reference: "REF", userId: 2, status: "success" } as any); const res = response(); await verifyPayment({ body: { reference: "REF" }, user: { id: 2 } } as any, res); expect(res.status).toHaveBeenCalledWith(200); expect(verifyTransaction).not.toHaveBeenCalled(); });
  it("rejects provider amount or currency mismatches", async () => { vi.mocked(payment.findPaymentByReference).mockResolvedValueOnce({ reference: "REF", userId: 2, status: "pending", amount: 100, currency: "ZAR" } as any); vi.mocked(verifyTransaction).mockResolvedValueOnce({ status: "success", amount: 10000, currency: "USD" } as any); const res = response(); await verifyPayment({ body: { reference: "REF" }, user: { id: 2 } } as any, res); expect(res.status).toHaveBeenCalledWith(400); });
});

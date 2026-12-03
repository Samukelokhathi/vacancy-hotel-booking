import { describe, expect, it, vi } from "vitest";
vi.mock("../services/hotelServices.js", () => ({ createHotel: vi.fn() }));
import { addHotel } from "./hotelControllers.js";
const response = () => { const res: any = {}; res.status = vi.fn(() => res); res.json = vi.fn(() => res); return res; };
describe("hotel input validation", () => { it("rejects missing hotel name", async () => { const res = response(); await addHotel({ body: { description: "Nice", address: "1 Main", city: "Durban", starRating: 4, pricePerNight: 1000 }, user: { id: 1 } } as any, res); expect(res.status).toHaveBeenCalledWith(400); }); });

import { describe, expect, it, vi } from "vitest";
vi.mock("../config/database.js", () => ({ query: vi.fn() }));
import { query } from "../config/database.js";
import { countBookedRooms } from "./bookingService.js";
describe("booking availability", () => {
  it("counts overlapping approved bookings for the same room", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [{ booked: 2 }] } as any);
    await expect(countBookedRooms(4, "2026-12-10", "2026-12-12")).resolves.toBe(2);
    const [sql, params] = vi.mocked(query).mock.calls[0];
    expect(sql).toContain("status = 'approved'");
    expect(sql).toContain("created_at > NOW() - INTERVAL '30 minutes'");
    expect(sql).toContain("p.status = 'success'");
    expect(sql).toContain("check_in < $3");
    expect(sql).toContain("check_out > $2");
    expect(params).toEqual([4, "2026-12-10", "2026-12-12"]);
  });
});

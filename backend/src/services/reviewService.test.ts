import { describe, expect, it, vi } from "vitest";
vi.mock("../config/database.js", () => ({ query: vi.fn() }));
import { query } from "../config/database.js";
import { canUserReview } from "./reviewService.js";
describe("review eligibility query", () => {
  it("requires an approved completed stay and no existing review", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [{ id: 9 }] } as any);
    await expect(canUserReview(3, 7)).resolves.toEqual({ id: 9 });
    expect(vi.mocked(query).mock.calls[0][0]).toContain("b.status = 'approved'");
    expect(vi.mocked(query).mock.calls[0][0]).toContain("b.check_out < CURRENT_DATE");
    expect(vi.mocked(query).mock.calls[0][0]).toContain("rv.id IS NULL");
  });
});

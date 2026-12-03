import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../services/reviewService.js", () => ({ canUserReview: vi.fn(), hasUserReviewed: vi.fn(), createReview: vi.fn(), findReviewById: vi.fn(), deleteReview: vi.fn() }));
import * as service from "../services/reviewService.js";
import { createReview, deleteReview } from "./reviewControllers.js";
const response = () => { const res: any = {}; res.status = vi.fn(() => res); res.json = vi.fn(() => res); return res; };
describe("review controllers", () => {
  beforeEach(() => vi.clearAllMocks());
  it("rejects ratings outside 1 to 5", async () => {
    const res = response();
    await createReview({ body: { hotelId: 1, rating: 8, comment: "bad" }, user: { id: 2 } } as any, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });
  it("requires an eligible completed stay", async () => {
    vi.mocked(service.canUserReview).mockResolvedValueOnce(null as any);
    const res = response();
    await createReview({ body: { hotelId: 1, rating: 5, comment: "Great" }, user: { id: 2 } } as any, res);
    expect(res.status).toHaveBeenCalledWith(403);
  });
  it("returns 409 when the guest already reviewed the hotel", async () => {
    vi.mocked(service.hasUserReviewed).mockResolvedValueOnce(true);
    const res = response();
    await createReview({ body: { hotelId: 1, rating: 5, comment: "Great" }, user: { id: 2 } } as any, res);
    expect(res.status).toHaveBeenCalledWith(409);
  });
  it("allows deletion only to owner or admin", async () => {
    vi.mocked(service.findReviewById).mockResolvedValueOnce({ id: 1, userId: 99 } as any);
    const res = response();
    await deleteReview({ params: { id: "1" }, user: { id: 2, role: "client" } } as any, res);
    expect(res.status).toHaveBeenCalledWith(403);
  });
});

import { describe, expect, it, vi } from "vitest";
vi.mock("../services/userService.js", () => ({ findUserByEmail: vi.fn() }));
vi.mock("jsonwebtoken", () => ({ default: { verify: vi.fn() } }));
import jwt from "jsonwebtoken";
import { findUserByEmail } from "../services/userService.js";
import { adminOnly, protect } from "./authMiddleware.js";
const response = () => { const res: any = {}; res.status = vi.fn(() => res); res.json = vi.fn(() => res); return res; };
describe("auth middleware", () => {
  it("rejects requests without a bearer token", async () => { const res = response(); await protect({ headers: {} } as any, res, vi.fn()); expect(res.status).toHaveBeenCalledWith(401); });
  it("rejects invalid tokens", async () => { vi.mocked(jwt.verify).mockImplementationOnce(() => { throw new Error("bad token"); }); const res = response(); await protect({ headers: { authorization: "Bearer bad" } } as any, res, vi.fn()); expect(res.status).toHaveBeenCalledWith(401); });
  it("attaches the user for a valid token", async () => { process.env.JWT_SECRET = "test"; vi.mocked(jwt.verify).mockReturnValueOnce({ email: "guest@example.com" } as any); vi.mocked(findUserByEmail).mockResolvedValueOnce({ id: 4, email: "guest@example.com", role: "client", password: "secret" } as any); const req: any = { headers: { authorization: "Bearer good" } }; const next = vi.fn(); await protect(req, response(), next); expect(req.user.id).toBe(4); expect(req.user.password).toBeUndefined(); expect(next).toHaveBeenCalled(); });
  it("allows admins and blocks clients", () => { const res = response(); const next = vi.fn(); adminOnly({ user: { role: "client" } } as any, res, next); expect(res.status).toHaveBeenCalledWith(403); adminOnly({ user: { role: "admin" } } as any, response(), next); expect(next).toHaveBeenCalled(); });
});

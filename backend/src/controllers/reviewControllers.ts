import type { Request, Response } from "express";
import type { AuthRequest } from "../middleware/authMiddleware.js";
import * as reviewService from "../services/reviewService.js";

const validHotelId = (value: unknown) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

export const getReviews = async (req: Request, res: Response) => {
  try {
    const hotelId = validHotelId(req.query.hotelId);
    if (!hotelId) return res.status(400).json({ message: "Valid hotelId is required" });
    return res.status(200).json(await reviewService.findReviewsByHotel(hotelId));
  } catch (error) {
    console.error("Reviews Error:", error);
    return res.status(500).json({ message: "Could not load reviews" });
  }
};

export const getReviewSummary = async (req: Request, res: Response) => {
  try {
    const hotelId = validHotelId(req.query.hotelId);
    if (!hotelId) return res.status(400).json({ message: "Valid hotelId is required" });
    return res.status(200).json(await reviewService.getSummary(hotelId));
  } catch (error) {
    console.error("Review Summary Error:", error);
    return res.status(500).json({ message: "Could not load review summary" });
  }
};

export const getCanReview = async (req: AuthRequest, res: Response) => {
  try {
    const hotelId = validHotelId(req.query.hotelId);
    if (!hotelId) return res.status(400).json({ message: "Valid hotelId is required" });
    return res.status(200).json({ canReview: !!(await reviewService.canUserReview(req.user!.id, hotelId)) });
  } catch (error) {
    console.error("Can Review Error:", error);
    return res.status(500).json({ message: "Could not check review eligibility" });
  }
};

export const createReview = async (req: AuthRequest, res: Response) => {
  try {
    const hotelId = validHotelId(req.body.hotelId);
    const rating = Number(req.body.rating);
    const comment = typeof req.body.comment === "string" ? req.body.comment.trim() : "";
    if (!hotelId || !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 1000)
      return res.status(400).json({ message: "Provide a hotel, a rating from 1 to 5 and a comment under 1000 characters" });
    if (await reviewService.hasUserReviewed(req.user!.id, hotelId))
      return res.status(409).json({ message: "You have already reviewed this hotel" });
    const booking = await reviewService.canUserReview(req.user!.id, hotelId);
    if (!booking) return res.status(403).json({ message: "A completed approved stay is required to review this hotel" });
    return res.status(201).json(await reviewService.createReview(req.user!.id, { hotelId, rating, comment }, booking.id));
  } catch (error: any) {
    if (error?.code === "23505") return res.status(409).json({ message: "You have already reviewed this hotel" });
    console.error("Create Review Error:", error);
    return res.status(500).json({ message: "Could not create review" });
  }
};

export const updateReview = async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id));
    const rating = Number(req.body.rating);
    const comment = typeof req.body.comment === "string" ? req.body.comment.trim() : "";
    if (!Number.isInteger(id) || id < 1 || !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 1000)
      return res.status(400).json({ message: "Invalid review details" });
    const review = await reviewService.updateReview(id, req.user!.id, rating, comment);
    return review ? res.status(200).json(review) : res.status(404).json({ message: "Review not found" });
  } catch (error) {
    console.error("Update Review Error:", error);
    return res.status(500).json({ message: "Could not update review" });
  }
};

export const deleteReview = async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id));
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: "Invalid review ID" });
    const existing = await reviewService.findReviewById(id);
    if (!existing) return res.status(404).json({ message: "Review not found" });
    if (req.user!.role !== "admin" && existing.userId !== req.user!.id)
      return res.status(403).json({ message: "You cannot delete this review" });
    await reviewService.deleteReview(id);
    return res.status(200).json({ message: "Review deleted" });
  } catch (error) {
    console.error("Delete Review Error:", error);
    return res.status(500).json({ message: "Could not delete review" });
  }
};

export const getAllReviews = async (_req: AuthRequest, res: Response) => {
  try { return res.status(200).json(await reviewService.findAllReviews()); }
  catch (error) { console.error("All Reviews Error:", error); return res.status(500).json({ message: "Could not load reviews" }); }
};

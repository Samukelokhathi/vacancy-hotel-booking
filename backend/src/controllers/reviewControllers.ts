import { type Request, type Response } from "express";
import * as reviewService from "../services/reviewService.js";
import * as hotelService from "../services/hotelServices.js";
import { type AuthRequest } from "../middleware/authMiddleware.js";

const MAX_COMMENT_LENGTH = 1000;

export const getHotelReviews = async (req: Request, res: Response) => {
  const hotelId = Number(req.query.hotelId);
  if (!hotelId || Number.isNaN(hotelId)) {
    return res.status(400).json({ message: "hotelId is required" });
  }

  try {
    const [reviews, summary] = await Promise.all([
      reviewService.findReviewsByHotel(hotelId),
      reviewService.getReviewSummary(hotelId),
    ]);
    return res.status(200).json({ reviews, summary });
  } catch (error) {
    console.error("Get Reviews Error:", error);
    return res.status(500).json({ message: "Error retrieving reviews" });
  }
};

// POST /reviews  { hotelId, rating, comment }  (logged-in users WITH a completed stay)
export const addReview = async (req: AuthRequest, res: Response) => {
  const hotelId = Number(req.body.hotelId);
  const rating = Number(req.body.rating);
  const comment =
    typeof req.body.comment === "string" ? req.body.comment.trim() : "";

  if (!hotelId || Number.isNaN(hotelId)) {
    return res.status(400).json({ message: "hotelId is required" });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Rating must be 1 to 5 stars" });
  }
  if (comment.length > MAX_COMMENT_LENGTH) {
    return res.status(400).json({
      message: `Comment must be ${MAX_COMMENT_LENGTH} characters or less`,
    });
  }

  try {
    const hotel = await hotelService.findHotelById(hotelId);
    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }
    const stayed = await reviewService.hasCompletedStay(req.user!.id, hotelId);
    if (!stayed) {
      return res.status(403).json({
        message: "A completed approved stay is required to review this hotel",
      });
    }
    const review = await reviewService.saveReview(
      req.user!.id,
      hotelId,
      rating,
      comment,
    );
    return res.status(201).json(review);
  } catch (error) {
    console.error("Add Review Error:", error);
    return res.status(500).json({ message: "Error saving review" });
  }
};

// DELETE /reviews/:id  (the author, or an admin)
export const removeReview = async (req: AuthRequest, res: Response) => {
  const id = parseInt(String(req.params.id));
  if (Number.isNaN(id)) {
    return res.status(400).json({ message: "Invalid review id" });
  }

  try {
    const review = await reviewService.findReviewById(id);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }
    if (req.user!.role !== "admin" && review.userId !== req.user!.id) {
      return res.status(403).json({ message: "Access denied" });
    }
    await reviewService.deleteReview(id);
    return res.status(200).json({ message: "Review deleted", id });
  } catch (error) {
    console.error("Delete Review Error:", error);
    return res.status(500).json({ message: "Error deleting review" });
  }
};

// ADDED: GET /reviews/eligibility?hotelId=1  (logged-in) -> { canReview }
export const getReviewEligibility = async (req: AuthRequest, res: Response) => {
  const hotelId = Number(req.query.hotelId);
  if (!hotelId || Number.isNaN(hotelId)) {
    return res.status(400).json({ message: "hotelId is required" });
  }

  try {
    const canReview = await reviewService.hasCompletedStay(
      req.user!.id,
      hotelId,
    );
    return res.status(200).json({ canReview });
  } catch (error) {
    console.error("Eligibility Error:", error);
    return res.status(500).json({ message: "Error checking eligibility" });
  }
};

export const getHotelComments = async (req: Request, res: Response) => {
  const hotelId = Number(req.query.hotelId);
  if (!hotelId || Number.isNaN(hotelId)) {
    return res.status(400).json({ message: "hotelId is required" });
  }

  try {
    const comments = await reviewService.findCommentsByHotel(hotelId);
    return res.status(200).json(comments);
  } catch (error) {
    console.error("Get Comments Error:", error);
    return res.status(500).json({ message: "Error retrieving comments" });
  }
};

export const addHotelComment = async (req: AuthRequest, res: Response) => {
  const hotelId = Number(req.body.hotelId);
  const comment =
    typeof req.body.comment === "string" ? req.body.comment.trim() : "";

  if (!hotelId || Number.isNaN(hotelId)) {
    return res.status(400).json({ message: "hotelId is required" });
  }
  if (!comment) {
    return res.status(400).json({ message: "Comment cannot be empty" });
  }
  if (comment.length > MAX_COMMENT_LENGTH) {
    return res.status(400).json({
      message: `Comment must be ${MAX_COMMENT_LENGTH} characters or less`,
    });
  }

  try {
    const hotel = await hotelService.findHotelById(hotelId);
    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }
    const saved = await reviewService.addComment(req.user!.id, hotelId, comment);
    return res.status(201).json(saved);
  } catch (error) {
    console.error("Add Comment Error:", error);
    return res.status(500).json({ message: "Error saving comment" });
  }
};

  export const removeHotelComment = async (req: AuthRequest, res: Response) => {
  const id = parseInt(String(req.params.id));
  if (Number.isNaN(id)) {
    return res.status(400).json({ message: "Invalid comment id" });
  }

  try {
    const existing = await reviewService.findCommentById(id);
    if (!existing) {
      return res.status(404).json({ message: "Comment not found" });
    }
    if (req.user!.role !== "admin" && existing.userId !== req.user!.id) {
      return res.status(403).json({ message: "Access denied" });
    }
    await reviewService.deleteComment(id);
    return res.status(200).json({ message: "Comment deleted", id });
  } catch (error) {
    console.error("Delete Comment Error:", error);
    return res.status(500).json({ message: "Error deleting comment" });
  }
};
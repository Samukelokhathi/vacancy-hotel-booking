import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { createReview, deleteReview, getAllReviews, getCanReview, getReviewSummary, getReviews, updateReview } from "../controllers/reviewControllers.js";

const router = Router();
router.get("/summary", getReviewSummary);
router.get("/can-review", protect, getCanReview);
router.get("/all", protect, adminOnly, getAllReviews);
router.get("/", getReviews);
router.post("/", protect, createReview);
router.put("/:id", protect, updateReview);
router.delete("/:id", protect, deleteReview);
export default router;

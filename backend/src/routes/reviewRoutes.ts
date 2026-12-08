import { Router } from "express";
import {
  getHotelReviews,
  addReview,
  removeReview,
  getReviewEligibility,
  getHotelComments,
  addHotelComment,
  removeHotelComment,
} from "../controllers/reviewControllers.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getHotelReviews);
router.post("/", protect, addReview);

router.get("/eligibility", protect, getReviewEligibility);

router.get("/comments", getHotelComments);
router.post("/comments", protect, addHotelComment);
router.delete("/comments/:id", protect, removeHotelComment);

router.delete("/:id", protect, removeReview);

export default router;

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../store/store";
import { api, getErrorMessage } from "../../api/axios";
import type { Review, ReviewSummary } from "../../models/hotel.types";
import styles from "./reviews.module.css";

const MAX_COMMENT_LENGTH = 1000;

function Stars({ value }: { value: number }) {
  return (
    <span className={styles.stars} aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      <span className={styles.starsEmpty}>{"★".repeat(5 - value)}</span>
    </span>
  );
}

export default function Reviews({ hotelId }: { hotelId: number }) {
  const { user, isAuthenticated } = useSelector(
    (state: RootState) => state.login,
  );

  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({
    average: 0,
    count: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formMessage, setFormMessage] = useState("");

  const myReview = reviews.find((review) => review.userId === user?.id);

  const loadReviews = useCallback(async () => {
    try {
      const response = await api.get<{
        reviews: Review[];
        summary: ReviewSummary;
      }>("/reviews", { params: { hotelId } });
      setReviews(
        Array.isArray(response.data?.reviews) ? response.data.reviews : [],
      );
      setSummary(
        typeof response.data?.summary?.count === "number"
          ? response.data.summary
          : { average: 0, count: 0 },
      );
      setLoadError("");
    } catch (error) {
      setReviews([]); 
      setLoadError(getErrorMessage(error, "Could not load reviews."));
    } finally {
      setIsLoading(false);
    }
  }, [hotelId]);

  useEffect(() => {
    setIsLoading(true);
    loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    if (myReview) {
      setRating(myReview.rating);
      setComment(myReview.comment);
    } else {
      setRating(0);
      setComment("");
    }
  }, [myReview?.id, myReview?.rating, myReview?.comment]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setFormMessage("");

    if (rating < 1) {
      setFormError("Please choose a star rating.");
      return;
    }

    setIsSaving(true);
    try {
      await api.post("/reviews", { hotelId, rating, comment: comment.trim() });
      await loadReviews();
      setFormMessage(
        myReview ? "Your review was updated." : "Thanks for your review!",
      );
    } catch (error) {
      setFormError(getErrorMessage(error, "Could not save your review."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (reviewId: number) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await api.delete(`/reviews/${reviewId}`);
      setFormMessage("");
      await loadReviews();
    } catch (error) {
      alert(getErrorMessage(error, "Could not delete the review."));
    }
  };

  const shownRating = hoverRating || rating;

  return (
    <section className={styles.section} id="reviews">
      <h2 className={styles.title}>
        <span className={styles.titleStar}>★</span>
        {summary.count > 0
          ? ` ${summary.average.toFixed(1)} · ${summary.count} ${summary.count === 1 ? "review" : "reviews"}`
          : " No reviews yet"}
      </h2>

      {isAuthenticated ? (
        <form className={styles.form} onSubmit={handleSubmit}>
          <p className={styles.formTitle}>
            {myReview ? "Edit your review" : "Leave a review"}
          </p>

          <div
            className={styles.picker}
            role="radiogroup"
            aria-label="Star rating"
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                className={`${styles.pickerStar} ${star <= shownRating ? styles.pickerStarOn : ""}`}
                onMouseEnter={() => setHoverRating(star)}
                onClick={() => setRating(star)}
              >
                ★
              </button>
            ))}
          </div>

          <textarea
            className={styles.textarea}
            placeholder="Share your experience (optional)"
            value={comment}
            maxLength={MAX_COMMENT_LENGTH}
            rows={4}
            onChange={(event) => setComment(event.target.value)}
          />
          <p className={styles.counter}>
            {comment.length}/{MAX_COMMENT_LENGTH}
          </p>

          {formError && <p className={styles.error}>{formError}</p>}
          {formMessage && <p className={styles.success}>{formMessage}</p>}

          <button type="submit" className={styles.submit} disabled={isSaving}>
            {isSaving
              ? "Saving..."
              : myReview
                ? "Update review"
                : "Post review"}
          </button>
        </form>
      ) : (
        <p className={styles.loginPrompt}>
          <Link to="/login">Log in</Link> to rate this hotel and leave a
          comment.
        </p>
      )}

      {isLoading ? (
        <p className={styles.muted}>Loading reviews...</p>
      ) : loadError ? (
        <p className={styles.error}>{loadError}</p>
      ) : reviews.length === 0 ? (
        <p className={styles.muted}>Be the first to review this hotel.</p>
      ) : (
        <ul className={styles.list}>
          {reviews.map((review) => {
            const canDelete =
              user?.role === "admin" || review.userId === user?.id;
            return (
              <li key={review.id} className={styles.item}>
                <div className={styles.itemHeader}>
                  <span className={styles.avatar} aria-hidden="true">
                    {review.reviewerName.charAt(0).toUpperCase() || "U"}
                  </span>
                  <div>
                    <p className={styles.name}>
                      {review.reviewerName}
                      {review.userId === user?.id && (
                        <span className={styles.youBadge}>You</span>
                      )}
                    </p>
                    <p className={styles.date}>
                      {new Date(review.createdAt).toLocaleDateString("en-ZA", {
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <Stars value={review.rating} />
                {review.comment && (
                  <p className={styles.comment}>{review.comment}</p>
                )}
                {canDelete && (
                  <button
                    type="button"
                    className={styles.deleteBtn}
                    onClick={() => handleDelete(review.id)}
                  >
                    Delete
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

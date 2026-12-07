import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../store/store";
import { api, getErrorMessage } from "../../api/axios";
import type {
  HotelComment,
  Review,
  ReviewSummary,
} from "../../models/hotel.types";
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

const formatMonth = (date: string) =>
  new Date(date).toLocaleDateString("en-ZA", { month: "long", year: "numeric" });

export default function Reviews({ hotelId }: { hotelId: number }) {
  const { user, isAuthenticated } = useSelector(
    (state: RootState) => state.login,
  );

  // ---------- star reviews (need a completed approved stay) ----------
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({
    average: 0,
    count: 0,
  });
  const [canReview, setCanReview] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formMessage, setFormMessage] = useState("");

  // ---------- open comments (any logged-in user) ----------
  const [comments, setComments] = useState<HotelComment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [commentError, setCommentError] = useState("");

  const myReview = reviews.find((review) => review.userId === user?.id);

  const loadReviews = useCallback(async () => {
    try {
      const response = await api.get<{
        reviews: Review[];
        summary: ReviewSummary;
      }>("/reviews", { params: { hotelId } });
      // never trust the response shape, so a bad response can't crash the page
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

  const loadComments = useCallback(async () => {
    try {
      const response = await api.get<HotelComment[]>("/reviews/comments", {
        params: { hotelId },
      });
      setComments(Array.isArray(response.data) ? response.data : []);
    } catch {
      setComments([]);
    }
  }, [hotelId]);

  useEffect(() => {
    setIsLoading(true);
    loadReviews();
    loadComments();
  }, [loadReviews, loadComments]);

  // ask the server whether this user has a completed approved stay here
  useEffect(() => {
    if (!isAuthenticated) {
      setCanReview(false);
      return;
    }
    setCanReview(null);
    api
      .get<{ canReview: boolean }>("/reviews/eligibility", {
        params: { hotelId },
      })
      .then((response) => setCanReview(!!response.data?.canReview))
      .catch(() => setCanReview(false));
  }, [hotelId, isAuthenticated]);

  // when the user already reviewed this hotel, fill the form so they can edit it
  useEffect(() => {
    if (myReview) {
      setRating(myReview.rating);
      setReviewText(myReview.comment);
    } else {
      setRating(0);
      setReviewText("");
    }
  }, [myReview?.id, myReview?.rating, myReview?.comment]);

  const handleSubmitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setFormMessage("");

    if (rating < 1) {
      setFormError("Please choose a star rating.");
      return;
    }

    setIsSaving(true);
    try {
      await api.post("/reviews", {
        hotelId,
        rating,
        comment: reviewText.trim(),
      });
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

  const handleDeleteReview = async (reviewId: number) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await api.delete(`/reviews/${reviewId}`);
      setFormMessage("");
      await loadReviews();
    } catch (error) {
      alert(getErrorMessage(error, "Could not delete the review."));
    }
  };

  const handlePostComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCommentError("");

    if (!newComment.trim()) {
      setCommentError("Please write a comment first.");
      return;
    }

    setIsPosting(true);
    try {
      await api.post("/reviews/comments", {
        hotelId,
        comment: newComment.trim(),
      });
      setNewComment("");
      await loadComments();
    } catch (error) {
      setCommentError(getErrorMessage(error, "Could not post your comment."));
    } finally {
      setIsPosting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await api.delete(`/reviews/comments/${commentId}`);
      await loadComments();
    } catch (error) {
      alert(getErrorMessage(error, "Could not delete the comment."));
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

      {/* ---------- rate your stay (completed approved stay only) ---------- */}
      {!isAuthenticated ? (
        <p className={styles.note}>
          <Link to="/login">Log in</Link> to comment. Guests with a completed
          stay can also rate this hotel.
        </p>
      ) : canReview === null ? null : canReview ? (
        <form className={styles.form} onSubmit={handleSubmitReview}>
          <p className={styles.formTitle}>
            {myReview ? "Edit your review" : "Rate your stay"}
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
            placeholder="Tell others about your stay (optional)"
            value={reviewText}
            maxLength={MAX_COMMENT_LENGTH}
            rows={3}
            onChange={(event) => setReviewText(event.target.value)}
          />
          <p className={styles.counter}>
            {reviewText.length}/{MAX_COMMENT_LENGTH}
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
        <p className={styles.note}>
          A completed approved stay is required to rate this hotel. You can
          still leave a comment below.
        </p>
      )}

      {/* ---------- guest reviews ---------- */}
      {isLoading ? (
        <p className={styles.muted}>Loading reviews...</p>
      ) : loadError ? (
        <p className={styles.error}>{loadError}</p>
      ) : reviews.length === 0 ? (
        <p className={styles.muted}>No guest reviews yet.</p>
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
                      {formatMonth(review.createdAt)}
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
                    onClick={() => handleDeleteReview(review.id)}
                  >
                    Delete
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <h3 className={styles.subTitle}>
        Comments{comments.length > 0 ? ` (${comments.length})` : ""}
      </h3>

      {isAuthenticated && (
        <form className={styles.form} onSubmit={handlePostComment}>
          <textarea
            className={styles.textarea}
            placeholder="Write a comment about this hotel"
            value={newComment}
            maxLength={MAX_COMMENT_LENGTH}
            rows={3}
            onChange={(event) => setNewComment(event.target.value)}
          />
          <p className={styles.counter}>
            {newComment.length}/{MAX_COMMENT_LENGTH}
          </p>
          {commentError && <p className={styles.error}>{commentError}</p>}
          <button type="submit" className={styles.submit} disabled={isPosting}>
            {isPosting ? "Posting..." : "Post comment"}
          </button>
        </form>
      )}

      {comments.length === 0 ? (
        <p className={styles.muted}>
          {isAuthenticated
            ? "No comments yet. Start the conversation."
            : "No comments yet."}
        </p>
      ) : (
        <ul className={styles.commentList}>
          {comments.map((item) => {
            const canDelete =
              user?.role === "admin" || item.userId === user?.id;
            return (
              <li key={item.id} className={styles.item}>
                <div className={styles.itemHeader}>
                  <span className={styles.avatar} aria-hidden="true">
                    {item.commenterName.charAt(0).toUpperCase() || "U"}
                  </span>
                  <div>
                    <p className={styles.name}>
                      {item.commenterName}
                      {item.userId === user?.id && (
                        <span className={styles.youBadge}>You</span>
                      )}
                    </p>
                    <p className={styles.date}>{formatMonth(item.createdAt)}</p>
                  </div>
                </div>
                <p className={styles.comment}>{item.comment}</p>
                {canDelete && (
                  <button
                    type="button"
                    className={styles.deleteBtn}
                    onClick={() => handleDeleteComment(item.id)}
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
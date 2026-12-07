import { query } from "../config/database.js";
import { type Review, type ReviewSummary } from "../models/hotel.types.js";

const reviewColumns = `review.id,
  review.user_id AS "userId",
  review.hotel_id AS "hotelId",
  review.rating,
  review.comment,
  review.created_at AS "createdAt",
  review.updated_at AS "updatedAt",
  TRIM(u.name || CASE WHEN u.surname <> '' THEN ' ' || LEFT(u.surname, 1) || '.' ELSE '' END) AS "reviewerName"`;

export const findReviewsByHotel = async (
  hotelId: number,
): Promise<Review[]> => {
  const { rows } = await query(
    `SELECT ${reviewColumns}
     FROM reviews r
     JOIN users u ON u.id = review.user_id
     WHERE review.hotel_id = $1
     ORDER BY review.created_at DESC`,
    [hotelId],
  );
  return rows;
};

export const findReviewById = async (id: number): Promise<Review | null> => {
  const { rows } = await query(
    `SELECT ${reviewColumns}
     FROM reviews r
     JOIN users u ON u.id = review.user_id
     WHERE review.id = $1`,
    [id],
  );
  return rows[0] || null;
};

export const getReviewSummary = async (
  hotelId: number,
): Promise<ReviewSummary> => {
  const { rows } = await query(
    `SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float8 AS average,
            COUNT(*)::int AS count
     FROM reviews
     WHERE hotel_id = $1`,
    [hotelId],
  );
  return rows[0];
};

export const saveReview = async (
  userId: number,
  hotelId: number,
  rating: number,
  comment: string,
): Promise<Review> => {
  const { rows } = await query(
    `INSERT INTO reviews (user_id, hotel_id, rating, comment)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, hotel_id)
     DO UPDATE SET rating = EXCLUDED.rating,
                   comment = EXCLUDED.comment,
                   updated_at = NOW()
     RETURNING id`,
    [userId, hotelId, rating, comment],
  );
  return (await findReviewById(rows[0].id)) as Review;
};

export const deleteReview = async (id: number): Promise<boolean> => {
  const { rowCount } = await query(`DELETE FROM reviews WHERE id = $1`, [id]);
  return (rowCount ?? 0) > 0;
};

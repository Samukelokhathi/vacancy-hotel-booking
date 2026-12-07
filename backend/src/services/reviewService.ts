import { query } from "../config/database.js";
import {
  type HotelComment,
  type Review,
  type ReviewSummary,
} from "../models/hotel.types.js";

// reviewerName is "Name S." - we never send the reviewer's email or full surname
const reviewColumns = `review.id,
  review.user_id AS "userId",
  review.hotel_id AS "hotelId",
  review.rating,
  review.comment,
  review.created_at AS "createdAt",
  review.updated_at AS "updatedAt",
  TRIM(u.name || CASE WHEN u.surname <> '' THEN ' ' || LEFT(u.surname, 1) || '.' ELSE '' END) AS "reviewerName"`;

export const findReviewsByHotel = async (hotelId: number): Promise<Review[]> => {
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


export const hasCompletedStay = async (
  userId: number,
  hotelId: number,
): Promise<boolean> => {
  const { rows } = await query(
    `SELECT 1
     FROM bookings b
     JOIN rooms r ON review.id = b.room_id
     WHERE b.user_id = $1
       AND review.hotel_id = $2
       AND b.status = 'approved'
       AND b.check_out <= CURRENT_DATE
     LIMIT 1`,
    [userId, hotelId],
  );
  return rows.length > 0;
};


const commentColumns = `c.id,
  c.user_id AS "userId",
  c.hotel_id AS "hotelId",
  c.comment,
  c.created_at AS "createdAt",
  TRIM(u.name || CASE WHEN u.surname <> '' THEN ' ' || LEFT(u.surname, 1) || '.' ELSE '' END) AS "commenterName"`;

export const findCommentsByHotel = async (
  hotelId: number,
): Promise<HotelComment[]> => {
  const { rows } = await query(
    `SELECT ${commentColumns}
     FROM hotel_comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.hotel_id = $1
     ORDER BY c.created_at DESC`,
    [hotelId],
  );
  return rows;
};

export const findCommentById = async (
  id: number,
): Promise<HotelComment | null> => {
  const { rows } = await query(
    `SELECT ${commentColumns}
     FROM hotel_comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.id = $1`,
    [id],
  );
  return rows[0] || null;
};

export const addComment = async (
  userId: number,
  hotelId: number,
  comment: string,
): Promise<HotelComment> => {
  const { rows } = await query(
    `INSERT INTO hotel_comments (user_id, hotel_id, comment)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [userId, hotelId, comment],
  );
  return (await findCommentById(rows[0].id)) as HotelComment;
};

export const deleteComment = async (id: number): Promise<boolean> => {
  const { rowCount } = await query(`DELETE FROM hotel_comments WHERE id = $1`, [
    id,
  ]);
  return (rowCount ?? 0) > 0;
};
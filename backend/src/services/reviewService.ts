import { query } from "../config/database.js";
import type { ReviewInput } from "../models/hotel.types.js";

export const findReviewsByHotel = async (hotelId: number) => {
  const { rows } = await query(
    `SELECT rv.id, rv.user_id AS "userId", rv.hotel_id AS "hotelId",
      rv.booking_id AS "bookingId", rv.rating, rv.comment,
      TO_CHAR(rv.created_at, 'YYYY-MM-DD HH24:MI') AS "createdAt",
      u.name || ' ' || LEFT(u.surname, 1) || '.' AS "reviewerName"
     FROM reviews rv JOIN users u ON u.id = rv.user_id
     WHERE rv.hotel_id = $1 ORDER BY rv.created_at DESC`, [hotelId]);
  return rows;
};

export const getSummary = async (hotelId: number) => {
  const { rows } = await query(
    `SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS average,
      COUNT(*)::integer AS count FROM reviews WHERE hotel_id = $1`, [hotelId]);
  return rows[0];
};

export const hasUserReviewed = async (userId: number, hotelId: number) => {
  const { rows } = await query("SELECT id FROM reviews WHERE user_id = $1 AND hotel_id = $2", [userId, hotelId]);
  return !!rows[0];
};

export const canUserReview = async (userId: number, hotelId: number) => {
  const { rows } = await query(
    `SELECT b.id FROM bookings b JOIN rooms r ON r.id = b.room_id
     LEFT JOIN reviews rv ON rv.user_id = b.user_id AND rv.hotel_id = r.hotel_id
     WHERE b.user_id = $1 AND r.hotel_id = $2 AND b.status = 'approved'
       AND b.check_out < CURRENT_DATE AND rv.id IS NULL
     ORDER BY b.check_out DESC LIMIT 1`, [userId, hotelId]);
  return rows[0] ?? null;
};

export const createReview = async (userId: number, input: ReviewInput, bookingId: number) => {
  const { rows } = await query(
    `INSERT INTO reviews (user_id, hotel_id, booking_id, rating, comment)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id AS "userId", hotel_id AS "hotelId", booking_id AS "bookingId",
       rating, comment, TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS "createdAt"`,
    [userId, input.hotelId, bookingId, input.rating, input.comment]);
  return rows[0];
};

export const updateReview = async (id: number, userId: number, rating: number, comment: string) => {
  const { rows } = await query(
    `UPDATE reviews SET rating = $1, comment = $2 WHERE id = $3 AND user_id = $4
     RETURNING id, user_id AS "userId", hotel_id AS "hotelId", booking_id AS "bookingId",
       rating, comment, TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS "createdAt"`,
    [rating, comment, id, userId]);
  return rows[0] ?? null;
};

export const deleteReview = async (id: number, userId?: number) => {
  const params: unknown[] = userId === undefined ? [id] : [id, userId];
  const where = userId === undefined ? "id = $1" : "id = $1 AND user_id = $2";
  const { rows } = await query(`DELETE FROM reviews WHERE ${where} RETURNING id`, params as any[]);
  return rows[0] ?? null;
};

export const findAllReviews = async () => {
  const { rows } = await query(
    `SELECT rv.id, rv.hotel_id AS "hotelId", rv.user_id AS "userId", rv.rating,
      rv.comment, TO_CHAR(rv.created_at, 'YYYY-MM-DD HH24:MI') AS "createdAt",
      h.name AS "hotelName", u.name || ' ' || u.surname AS "guestName"
     FROM reviews rv JOIN hotels h ON h.id = rv.hotel_id JOIN users u ON u.id = rv.user_id
     ORDER BY rv.created_at DESC`);
  return rows;
};

export const findReviewById = async (id: number) => {
  const { rows } = await query("SELECT id, user_id AS \"userId\" FROM reviews WHERE id = $1", [id]);
  return rows[0] ?? null;
};

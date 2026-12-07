export type UserRole = "client" | "admin";

export interface User {
  id: number;
  name: string;
  surname: string;
  cellphone: number;
  email: string;
  password: string;
  role: UserRole;
  createdat: Date;
}

export interface Hotel {
  id: number;
  name: string;
  description: string;
  address: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  starRating: number;
  pricePerNight: number;
  facilities: string[];
  policies: string;
  createdBy: number | null;
  createdAt: Date;
  coverImage: string | null;
  images?: HotelImage[];
  averageRating?: number;
  reviewCount?: number;
}

export type HotelInput = Omit<
  Hotel,
  "id" | "createdBy" | "createdAt" | "coverImage" | "images"
>;

export interface Room {
  id: number;
  hotelId: number;
  roomType: string;
  capacity: number;
  pricePerNight: number;
  quantity: number;
  createdAt: Date;
}

export type RoomInput = Omit<Room, "id" | "createdAt">;

export interface HotelImage {
  id: number;
  hotelId: number;
  url: string;
  mimeType?: string | null;
  isCover?: boolean;
}

export type HotelImageInput = {
  hotelId: number;
  url: string;
};

export type BookingStatus = "pending" | "approved" | "cancelled";
export interface Booking {
  id: number;
  userId: number;
  roomId: number;
  checkIn: string;
  checkOut: string;
  numberOfRooms: number;
  guests: number;
  status: BookingStatus;
  paid: boolean;
}

export type BookingInput = Omit<Booking, "id" | "userId" | "status" | "paid">;

export interface BookingDetails extends Booking {
  guestName: string;
  guestEmail: string;
  hotelName: string;
  roomType: string;
  totalPrice: number;
}

export type PaymentStatus = "pending" | "success" | "failed";

export interface Payment {
  id: number;
  bookingId: number;
  userId: number;
  reference: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paidAt: string | null;
}

export type PaymentInput = Omit<Payment, "id" | "status" | "paidAt">;

export interface PaymentDetails extends Payment {
  guestName: string;
  guestEmail: string;
  hotelName: string;
  roomType: string;
}

export interface Review {
  id: number;
  userId: number;
  hotelId: number;
  rating: number;
  comment: string;
  reviewerName: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewSummary {
  average: number;
  count: number;
}

// ADDED: open comments (any logged-in user, no rating)
export interface HotelComment {
  id: number;
  userId: number;
  hotelId: number;
  comment: string;
  commenterName: string;
  createdAt: Date;
}
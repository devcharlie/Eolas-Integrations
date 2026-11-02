export type Booking = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  industry: string | null;
  message: string | null;
  requested_start: string;
  duration_minutes: number;
  status: "pending" | "approved" | "declined";
  created_at: string;
  updated_at: string;
};

export interface Env {
  DB: D1Database;
  RESEND_API_KEY: string;
  BOOKING_NOTIFICATION_EMAIL: string;
  BOOKING_FROM_EMAIL: string;
  BOOKING_ADMIN_TOKEN: string;
  ICS_FEED_TOKEN: string;
  SITE_URL: string;
  BUSINESS_TIME_ZONE: string;
}

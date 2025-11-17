export type Booking = {
  id: number;
  customer_name: string;
  phone_number: string | null;
  party_size: number | null;
  booking_time: string;
  notes: string | null;
  source: 'phone' | 'manual';
  created_at: string;
};

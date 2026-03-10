import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('hotels')
export class Hotel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ unique: true, length: 255 })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'smallint', nullable: true })
  stars: number;

  @Column({ name: 'address_id', nullable: true })
  addressId: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ type: 'text', array: true, nullable: true })
  amenities: string[];

  @Column({ type: 'jsonb', nullable: true })
  images: any;

  @Column({ name: 'check_in_time', type: 'time', default: '14:00' })
  checkInTime: string;

  @Column({ name: 'check_out_time', type: 'time', default: '12:00' })
  checkOutTime: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ name: 'review_count', default: 0 })
  reviewCount: number;

  @Column({ length: 20, default: 'active' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

@Entity('room_types')
export class RoomType {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'hotel_id' })
  hotelId: string;

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'smallint' })
  capacity: number;

  @Column({ name: 'base_price', type: 'decimal', precision: 10, scale: 2 })
  basePrice: number;

  @Column({ type: 'text', array: true, nullable: true })
  amenities: string[];

  @Column({ type: 'jsonb', nullable: true })
  images: any;

  @Column({ name: 'total_rooms' })
  totalRooms: number;
}

@Entity('hotel_bookings')
export class HotelBooking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'booking_number', unique: true, length: 20 })
  bookingNumber: string;

  @Column({ name: 'customer_id' })
  customerId: string;

  @Column({ name: 'hotel_id' })
  hotelId: string;

  @Column({ name: 'room_type_id' })
  roomTypeId: string;

  @Column({ name: 'check_in', type: 'date' })
  checkIn: Date;

  @Column({ name: 'check_out', type: 'date' })
  checkOut: Date;

  @Column({ type: 'smallint' })
  guests: number;

  @Column({ type: 'smallint' })
  nights: number;

  @Column({ name: 'price_per_night', type: 'decimal', precision: 10, scale: 2 })
  pricePerNight: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total: number;

  @Column({ length: 20, default: 'confirmed' })
  status: string;

  @Column({ name: 'payment_status', length: 20, default: 'pending' })
  paymentStatus: string;

  @Column({ name: 'special_requests', type: 'text', nullable: true })
  specialRequests: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

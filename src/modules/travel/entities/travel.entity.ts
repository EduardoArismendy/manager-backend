import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('travel_packages')
export class TravelPackage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ length: 100 })
  destination: string;

  @Column({ name: 'origin_city', length: 100, nullable: true })
  originCity: string;

  @Column({ name: 'cover_url', length: 500, nullable: true })
  coverUrl: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ name: 'duration_nights' })
  durationNights: number;

  @Column({ name: 'includes_flight', default: false })
  includesFlight: boolean;

  @Column({ name: 'includes_hotel', default: false })
  includesHotel: boolean;

  @Column({ name: 'max_people', nullable: true })
  maxPeople: number;

  @Column({ type: 'jsonb', nullable: true })
  itinerary: any[];

  @Column({ type: 'jsonb', nullable: true })
  images: any[];

  @Column({ type: 'text', array: true, nullable: true })
  highlights: string[];

  @Column({ length: 20, default: 'active' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

@Entity('travel_bookings')
export class TravelBooking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'booking_number', unique: true, length: 20 })
  bookingNumber: string;

  @Column({ name: 'customer_id' })
  customerId: string;

  @Column({ name: 'package_id', nullable: true })
  packageId: string;

  @Column({ type: 'jsonb', nullable: true })
  flightData: any;

  @Column({ name: 'travel_date', type: 'date', nullable: true })
  travelDate: Date;

  @Column({ name: 'return_date', type: 'date', nullable: true })
  returnDate: Date;

  @Column({ nullable: true })
  adults: number;

  @Column({ nullable: true })
  children: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total: number;

  @Column({ length: 20, default: 'confirmed' })
  status: string;

  @Column({ name: 'payment_status', length: 20, default: 'pending' })
  paymentStatus: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

@Entity('experiences')
export class Experience {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ length: 100 })
  destination: string;

  @Column({ name: 'cover_url', length: 500, nullable: true })
  coverUrl: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ name: 'duration_hours', nullable: true })
  durationHours: number;

  @Column({ name: 'max_people', nullable: true })
  maxPeople: number;

  @Column({ length: 20, default: 'active' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

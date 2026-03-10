import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum ShipmentStatus {
  REQUESTED = 'requested',
  CONFIRMED = 'confirmed',
  ASSIGNED = 'assigned',
  PICKED_UP = 'picked_up',
  IN_TRANSIT = 'in_transit',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

export enum PackageType {
  DOCUMENT = 'document',
  SMALL = 'small',
  MEDIUM = 'medium',
  LARGE = 'large',
  FRAGILE = 'fragile',
}

@Entity('shipments')
export class Shipment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tracking_number', unique: true, length: 20 })
  trackingNumber: string;

  @Column({ name: 'sender_id' })
  senderId: string;

  @Column({ name: 'driver_id', nullable: true })
  driverId: string;

  @Column({ type: 'jsonb' })
  origin: Record<string, any>;

  @Column({ type: 'jsonb' })
  destination: Record<string, any>;

  @Column({ name: 'package_type', type: 'enum', enum: PackageType, nullable: true })
  packageType: PackageType;

  @Column({ name: 'weight_kg', type: 'decimal', precision: 6, scale: 2, nullable: true })
  weightKg: number;

  @Column({ type: 'enum', enum: ShipmentStatus, default: ShipmentStatus.REQUESTED })
  status: ShipmentStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  price: number;

  @Column({ name: 'estimated_time', nullable: true })
  estimatedTime: number;

  @Column({ name: 'pickup_at', type: 'timestamptz', nullable: true })
  pickupAt: Date;

  @Column({ name: 'delivered_at', type: 'timestamptz', nullable: true })
  deliveredAt: Date;

  @Column({ name: 'signature_url', length: 500, nullable: true })
  signatureUrl: string;

  @Column({ name: 'proof_photo_url', length: 500, nullable: true })
  proofPhotoUrl: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type DriverLocationDocument = DriverLocation & Document;

@Schema({ timestamps: true })
export class DriverLocation {
  @Prop({ required: true, index: true })
  driverId: string;

  @Prop({ required: true, index: true })
  orderId: string;

  @Prop({
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  })
  location: { type: string; coordinates: number[] };

  @Prop()
  heading: number;

  @Prop()
  speed: number;

  @Prop({ type: Date, expires: '24h', default: Date.now }) // TTL Index 24h
  createdAt: Date;
}

export const DriverLocationSchema = SchemaFactory.createForClass(DriverLocation);
DriverLocationSchema.index({ location: '2dsphere' });

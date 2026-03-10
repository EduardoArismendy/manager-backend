import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DriverLocation, DriverLocationDocument } from './schemas/driver-location.schema';

@Injectable()
export class TrackingService {
  private readonly logger = new Logger(TrackingService.name);

  constructor(
    @InjectModel(DriverLocation.name)
    private readonly locationModel: Model<DriverLocationDocument>,
  ) {}

  async saveLocation(data: {
    driverId: string;
    orderId: string;
    lat: number;
    lng: number;
    heading?: number;
    speed?: number;
  }) {
    const doc = new this.locationModel({
      driverId: data.driverId,
      orderId: data.orderId,
      location: { type: 'Point', coordinates: [data.lng, data.lat] },
      heading: data.heading,
      speed: data.speed,
    });
    await doc.save();
  }

  async getLastDriverLocation(orderId: string) {
    const loc = await this.locationModel
      .findOne({ orderId })
      .sort({ createdAt: -1 })
      .exec();
    
    if (!loc) return null;
    
    return {
      lat: loc.location.coordinates[1],
      lng: loc.location.coordinates[0],
      heading: loc.heading,
      speed: loc.speed,
      timestamp: loc.createdAt,
    };
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shipment, ShipmentStatus, PackageType } from './entities/shipment.entity';

@Injectable()
export class LogisticsService {
  constructor(
    @InjectRepository(Shipment)
    private readonly shipmentRepo: Repository<Shipment>,
  ) {}

  async calculateQuote(dto: {
    originLatLng: { lat: number; lng: number };
    destinationLatLng: { lat: number; lng: number };
    packageType: PackageType;
  }) {
    // Stub definition for Maps service distance calculation
    const distanceKm = 5.4; // TODO: Implement genuine maps calculateDistance

    const baseRates = {
      [PackageType.DOCUMENT]: { base: 3.0, perKm: 0.8 },
      [PackageType.SMALL]: { base: 4.5, perKm: 1.0 },
      [PackageType.MEDIUM]: { base: 6.0, perKm: 1.3 },
      [PackageType.LARGE]: { base: 9.0, perKm: 1.8 },
      [PackageType.FRAGILE]: { base: 8.0, perKm: 1.5 },
    };

    const rate = baseRates[dto.packageType];
    const basePrice = rate.base + distanceKm * rate.perKm;

    return {
      options: [
        { type: 'express', label: 'Express (1-2h)', price: basePrice * 1.5, estimatedMinutes: 90 },
        { type: 'standard', label: 'Estándar (3-5h)', price: basePrice, estimatedMinutes: 240 },
        { type: 'economy', label: 'Económico (24h)', price: basePrice * 0.7, estimatedMinutes: 1440 },
      ],
      distanceKm,
    };
  }

  async createShipment(senderId: string, dto: any): Promise<Shipment> {
    const trackingNumber = `TRK-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    const shipment = this.shipmentRepo.create({
      ...dto,
      senderId,
      trackingNumber,
      status: ShipmentStatus.REQUESTED,
    });
    return this.shipmentRepo.save(shipment) as any;
  }

  async getMyShipments(senderId: string) {
    return this.shipmentRepo.find({
      where: { senderId },
      order: { createdAt: 'DESC' },
    });
  }

  async updateStatus(id: string, status: ShipmentStatus, driverId?: string) {
    const shipment = await this.shipmentRepo.findOne({ where: { id } });
    if (!shipment) throw new NotFoundException('Envío no encontrado');

    shipment.status = status;
    if (driverId && status === ShipmentStatus.ASSIGNED) shipment.driverId = driverId;
    if (status === ShipmentStatus.PICKED_UP) shipment.pickupAt = new Date();
    if (status === ShipmentStatus.DELIVERED) shipment.deliveredAt = new Date();

    return this.shipmentRepo.save(shipment);
  }

  // Driver endpoints
  async getAvailableShipments() {
    return this.shipmentRepo.find({
      where: { status: ShipmentStatus.REQUESTED },
      order: { createdAt: 'DESC' },
      take: 20,
    });
  }
}

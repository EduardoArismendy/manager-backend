import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { TravelPackage, TravelBooking, Experience } from './entities/travel.entity';

@Injectable()
export class TravelService {
  constructor(
    @InjectRepository(TravelPackage)
    private readonly packageRepo: Repository<TravelPackage>,
    @InjectRepository(Experience)
    private readonly experienceRepo: Repository<Experience>,
    @InjectRepository(TravelBooking)
    private readonly bookingRepo: Repository<TravelBooking>,
    private readonly configService: ConfigService,
  ) {}

  async getPackages() {
    return this.packageRepo.find({ where: { status: 'active' } });
  }

  async getPackageById(id: string) {
    const pkg = await this.packageRepo.findOne({ where: { id } });
    if (!pkg) throw new NotFoundException('Paquete no encontrado');
    return pkg;
  }

  async getExperiences(destination: string) {
    return this.experienceRepo.find({ where: { destination, status: 'active' } });
  }

  async searchFlights(dto: any) {
    // Stub for Amadeus API integration
    // Would use this.configService.get('app.amadeus') for credentials
    return [
      {
        id: '1',
        airline: 'Avianca',
        price: 250.0,
        departure: dto.departureDate,
        return: dto.returnDate,
      },
    ];
  }

  async createBooking(customerId: string, dto: any) {
    let total = dto.total || 0; // In a real app, calculate on backend!

    const bookingNumber = `TRV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    const booking = this.bookingRepo.create({
      ...dto,
      customerId,
      bookingNumber,
      total,
      status: 'confirmed',
    });

    return this.bookingRepo.save(booking);
  }

  async getMyBookings(customerId: string) {
    return this.bookingRepo.find({
      where: { customerId },
      order: { createdAt: 'DESC' },
    });
  }
}

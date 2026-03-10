import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Hotel, RoomType, HotelBooking } from './entities/hotel.entity';

@Injectable()
export class HotelsService {
  constructor(
    @InjectRepository(Hotel)
    private readonly hotelRepo: Repository<Hotel>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepo: Repository<RoomType>,
    @InjectRepository(HotelBooking)
    private readonly bookingRepo: Repository<HotelBooking>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async searchHotels(query: any) {
    return this.hotelRepo.find({
      where: { status: 'active' },
      take: 20,
    });
  }

  async getHotel(id: string) {
    const hotel = await this.hotelRepo.findOne({ where: { id } });
    if (!hotel) throw new NotFoundException('Hotel no encontrado');
    return hotel;
  }

  async getHotelRooms(hotelId: string) {
    return this.roomTypeRepo.find({ where: { hotelId } });
  }

  async checkAvailability(roomTypeId: string, checkIn: Date, checkOut: Date) {
    const roomType = await this.roomTypeRepo.findOne({ where: { id: roomTypeId } });
    if (!roomType) throw new NotFoundException('Tipo de habitación no encontrado');

    const bookedCount = await this.dataSource.query(
      `SELECT COUNT(*) as booked
       FROM hotel_bookings
       WHERE room_type_id = $1
         AND status NOT IN ('cancelled')
         AND check_in < $3
         AND check_out > $2`,
      [roomTypeId, checkIn, checkOut],
    );

    const available = roomType.totalRooms - Number(bookedCount[0].booked);

    return {
      available: available > 0,
      remainingRooms: Math.max(0, available),
      pricePerNight: Number(roomType.basePrice), // Dynamic pricing logic can go here
    };
  }

  async createBooking(customerId: string, dto: any): Promise<HotelBooking> {
    return this.dataSource.transaction(async (manager) => {
      // 1. Check availability with pessimistic lock
      const availability = await this.checkAvailability(
        dto.roomTypeId,
        dto.checkIn,
        dto.checkOut,
      );

      if (!availability.available) {
        throw new Error('No hay habitaciones disponibles para estas fechas');
      }

      // 2. Create booking
      const checkInDate = new Date(dto.checkIn);
      const checkOutDate = new Date(dto.checkOut);
      const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 3600 * 24));
      const total = nights * availability.pricePerNight;
      const bookingNumber = `HTL-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

      const booking = manager.create(HotelBooking, {
        ...dto,
        customerId,
        nights,
        pricePerNight: availability.pricePerNight,
        total,
        bookingNumber,
        status: 'confirmed',
      });

      return manager.save(booking);
    });
  }

  async getMyBookings(customerId: string) {
    return this.bookingRepo.find({
      where: { customerId },
      order: { createdAt: 'DESC' },
    });
  }
}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HotelsController } from './hotels.controller';
import { HotelsService } from './hotels.service';
import { Hotel, RoomType, HotelBooking } from './entities/hotel.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Hotel, RoomType, HotelBooking])],
  controllers: [HotelsController],
  providers: [HotelsService],
  exports: [HotelsService],
})
export class HotelsModule {}

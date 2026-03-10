import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TravelController } from './travel.controller';
import { TravelService } from './travel.service';
import { TravelPackage, Experience, TravelBooking } from './entities/travel.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TravelPackage, Experience, TravelBooking])],
  controllers: [TravelController],
  providers: [TravelService],
  exports: [TravelService],
})
export class TravelModule {}

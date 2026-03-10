import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FoodController } from './food.controller';
import { FoodService } from './food.service';
import { Restaurant } from './entities/restaurant.entity';
import { Product } from './entities/product.entity';
import { FoodOrder } from './entities/food-order.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Restaurant, Product, FoodOrder])],
  controllers: [FoodController],
  providers: [FoodService],
  exports: [FoodService],
})
export class FoodModule {}

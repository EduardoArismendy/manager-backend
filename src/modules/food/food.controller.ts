import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { FoodService } from './food.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { User } from '../auth/entities/user.entity';
import { OrderStatus } from './entities/food-order.entity';
import { IsOptional, IsNumber, Min, Max, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class NearbyQueryDto {
  @ApiProperty({ example: -74.09 }) @Type(() => Number) @IsNumber() lng: number;
  @ApiProperty({ example: 4.66 }) @Type(() => Number) @IsNumber() lat: number;
  @ApiProperty({ required: false, default: 5 }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0.5) @Max(50) radiusKm?: number;
  @ApiProperty({ required: false, default: 1 }) @IsOptional() @Type(() => Number) page?: number = 1;
  @ApiProperty({ required: false, default: 20 }) @IsOptional() @Type(() => Number) limit?: number = 20;
}

class CreateOrderDto {
  @ApiProperty() restaurantId: string;
  @ApiProperty({ type: 'array' }) items: Array<{ productId: string; quantity: number; customizations?: any }>;
  @ApiProperty() deliveryAddress: any;
  @ApiProperty({ required: false }) couponCode?: string;
  @ApiProperty({ required: false }) specialInstructions?: string;
}

class CreateRestaurantDto {
  @ApiProperty() name: string;
  @ApiProperty({ required: false }) description?: string;
  @ApiProperty({ required: false }) phone?: string;
  @ApiProperty({ required: false }) email?: string;
  @ApiProperty({ required: false }) latitude?: number;
  @ApiProperty({ required: false }) longitude?: number;
  @ApiProperty({ required: false }) deliveryFee?: number;
  @ApiProperty({ required: false }) minOrder?: number;
}

@ApiTags('Food')
@Controller('api/v1/food')
export class FoodController {
  constructor(private readonly foodService: FoodService) {}

  // ── Pública / Cliente ──────────────────────────────────────

  @Get('restaurants')
  @ApiOperation({ summary: 'Listar restaurantes cercanos' })
  findNearby(@Query() query: NearbyQueryDto) {
    return this.foodService.findNearbyRestaurants({
      lng: query.lng,
      lat: query.lat,
      radiusKm: query.radiusKm,
      limit: query.limit,
      offset: ((query.page ?? 1) - 1) * (query.limit ?? 20),
    });
  }

  @Get('restaurants/:id')
  @ApiOperation({ summary: 'Detalle de restaurante' })
  findRestaurant(@Param('id') id: string) {
    return this.foodService.findRestaurantById(id);
  }

  @Get('restaurants/:id/products')
  @ApiOperation({ summary: 'Menú del restaurante' })
  getMenu(@Param('id') restaurantId: string) {
    return this.foodService.getRestaurantMenu(restaurantId);
  }

  // ── Órdenes (cliente autenticado) ─────────────────────────

  @Post('orders')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear orden de comida' })
  createOrder(@CurrentUser() user: User, @Body() dto: CreateOrderDto) {
    return this.foodService.createOrder(user.id, dto);
  }

  @Get('orders')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mis órdenes' })
  getMyOrders(@CurrentUser() user: User, @Query('page') page = 1, @Query('limit') limit = 20) {
    return this.foodService.getCustomerOrders(user.id, +page, +limit);
  }

  @Get('orders/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Detalle de orden' })
  getOrder(@Param('id') id: string) {
    return this.foodService.getOrderById(id);
  }

  @Post('orders/:id/cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancelar orden' })
  cancelOrder(@Param('id') id: string, @CurrentUser() user: User, @Body('reason') reason?: string) {
    return this.foodService.cancelOrder(id, user.id, reason);
  }

  // ── Partner ───────────────────────────────────────────────

  @Post('restaurants')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear restaurante (partner)' })
  createRestaurant(@CurrentUser() user: User, @Body() dto: CreateRestaurantDto) {
    return this.foodService.createRestaurant(user.id, dto as any);
  }

  @Patch('restaurants/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar restaurante (partner)' })
  updateRestaurant(@Param('id') id: string, @CurrentUser() user: User, @Body() dto: Partial<CreateRestaurantDto>) {
    return this.foodService.updateRestaurant(id, user.id, dto as any);
  }

  @Post('restaurants/:id/products')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear producto en el restaurante (partner)' })
  createProduct(@Param('id') restaurantId: string, @Body() dto: any) {
    return this.foodService.createProduct(restaurantId, dto);
  }

  @Patch('products/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar producto (partner)' })
  updateProduct(@Param('id') id: string, @Body() dto: any) {
    return this.foodService.updateProduct(id, dto);
  }

  @Get('restaurants/:id/orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Órdenes del restaurante (partner)' })
  getRestaurantOrders(@Param('id') restaurantId: string, @Query('page') page = 1, @Query('limit') limit = 20) {
    return this.foodService.getRestaurantOrders(restaurantId, +page, +limit);
  }

  @Patch('orders/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PARTNER, Role.ADMIN, Role.DRIVER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar estado de orden (partner/driver)' })
  updateOrderStatus(@Param('id') id: string, @Body('status') status: OrderStatus) {
    return this.foodService.updateOrderStatus(id, status);
  }
}

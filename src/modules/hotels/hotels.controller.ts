import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { HotelsService } from './hotels.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../auth/entities/user.entity';

@ApiTags('Hotels')
@Controller('api/v1/hotels')
export class HotelsController {
  constructor(private readonly hotelsService: HotelsService) {}

  @Get()
  @ApiOperation({ summary: 'Buscar hoteles' })
  search(@Query() query: any) {
    return this.hotelsService.searchHotels(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle del hotel' })
  getHotel(@Param('id') id: string) {
    return this.hotelsService.getHotel(id);
  }

  @Get(':id/rooms')
  @ApiOperation({ summary: 'Tipos de habitación' })
  getRooms(@Param('id') id: string) {
    return this.hotelsService.getHotelRooms(id);
  }

  @Get('rooms/:id/availability')
  @ApiOperation({ summary: 'Disponibilidad por fechas' })
  checkAvailability(@Param('id') id: string, @Query('checkIn') checkIn: string, @Query('checkOut') checkOut: string) {
    return this.hotelsService.checkAvailability(id, new Date(checkIn), new Date(checkOut));
  }

  @Post('bookings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear reserva' })
  createBooking(@CurrentUser() user: User, @Body() dto: any) {
    return this.hotelsService.createBooking(user.id, dto);
  }

  @Get('me/bookings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mis reservas' })
  getMyBookings(@CurrentUser() user: User) {
    return this.hotelsService.getMyBookings(user.id);
  }
}

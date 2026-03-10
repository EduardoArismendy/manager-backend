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
import { TravelService } from './travel.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../auth/entities/user.entity';

@ApiTags('Travel')
@Controller('api/v1/travel')
export class TravelController {
  constructor(private readonly travelService: TravelService) {}

  @Get('packages')
  @ApiOperation({ summary: 'Listar paquetes' })
  getPackages() {
    return this.travelService.getPackages();
  }

  @Get('packages/:id')
  @ApiOperation({ summary: 'Detalle de paquete' })
  getPackage(@Param('id') id: string) {
    return this.travelService.getPackageById(id);
  }

  @Get('experiences')
  @ApiOperation({ summary: 'Experiencias por destino' })
  getExperiences(@Query('destination') destination: string) {
    return this.travelService.getExperiences(destination);
  }

  @Post('flights/search')
  @ApiOperation({ summary: 'Buscar vuelos (Amadeus)' })
  searchFlights(@Body() dto: any) {
    return this.travelService.searchFlights(dto);
  }

  @Post('bookings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear reserva' })
  createBooking(@CurrentUser() user: User, @Body() dto: any) {
    return this.travelService.createBooking(user.id, dto);
  }

  @Get('me/bookings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mis reservas' })
  getMyBookings(@CurrentUser() user: User) {
    return this.travelService.getMyBookings(user.id);
  }
}

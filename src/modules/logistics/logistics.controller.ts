import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LogisticsService } from './logistics.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { User } from '../auth/entities/user.entity';

@ApiTags('Logistics')
@Controller('api/v1/logistics')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class LogisticsController {
  constructor(private readonly logisticsService: LogisticsService) {}

  @Post('quote')
  @ApiOperation({ summary: 'Cotizar envío' })
  quote(@Body() dto: any) {
    return this.logisticsService.calculateQuote(dto);
  }

  @Post('shipments')
  @ApiOperation({ summary: 'Crear envío' })
  createShipment(@CurrentUser() user: User, @Body() dto: any) {
    return this.logisticsService.createShipment(user.id, dto);
  }

  @Get('shipments')
  @ApiOperation({ summary: 'Mis envíos' })
  getMyShipments(@CurrentUser() user: User) {
    return this.logisticsService.getMyShipments(user.id);
  }

  // Driver Endpoints
  @Get('driver/available-shipments')
  @UseGuards(RolesGuard)
  @Roles(Role.DRIVER)
  @ApiOperation({ summary: 'Envíos disponibles (Driver)' })
  getAvailable() {
    return this.logisticsService.getAvailableShipments();
  }

  @Patch('driver/shipments/:id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.DRIVER)
  @ApiOperation({ summary: 'Actualizar estado de envío (Driver)' })
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: any,
    @CurrentUser() user: User,
  ) {
    return this.logisticsService.updateStatus(id, status, user.id);
  }
}

import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../auth/entities/user.entity';

@ApiTags('Payments')
@Controller('api/v1/payments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('intent')
  @ApiOperation({ summary: 'Crear Payment Intent (Stripe/PayPal)' })
  createIntent(@CurrentUser() user: User, @Body() dto: any) {
    return this.paymentsService.createIntent(user.id, dto);
  }

  @Post('confirm')
  @ApiOperation({ summary: 'Confirmar pago' })
  confirmPayment(@Body('paymentId') paymentId: string) {
    return this.paymentsService.confirmPayment(paymentId);
  }

  @Post('refund')
  @ApiOperation({ summary: 'Iniciar reembolso' })
  processRefund(@Body('paymentId') paymentId: string) {
    return this.paymentsService.processRefund(paymentId);
  }

  @Get('history')
  @ApiOperation({ summary: 'Historial de pagos' })
  getHistory(@CurrentUser() user: User) {
    return this.paymentsService.getHistory(user.id);
  }

  @Get('wallet')
  @ApiOperation({ summary: 'Saldo del wallet' })
  getWalletBalance(@CurrentUser() user: User) {
    return this.paymentsService.getWalletBalance(user.id);
  }

  @Post('wallet/topup')
  @ApiOperation({ summary: 'Recargar wallet' })
  topupWallet(@CurrentUser() user: User, @Body('amount') amount: number) {
    return this.paymentsService.topupWallet(user.id, amount);
  }
}

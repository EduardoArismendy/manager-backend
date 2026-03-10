import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Payment, WalletTransaction, PaymentStatus } from './entities/payment.entity';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(WalletTransaction)
    private readonly walletRepo: Repository<WalletTransaction>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {}

  async createIntent(userId: string, dto: any) {
    // Stub for Stripe Intent creation
    const payment = this.paymentRepo.create({
      userId,
      amount: dto.amount,
      currency: dto.currency || 'USD',
      referenceId: dto.referenceId,
      referenceType: dto.referenceType,
      method: dto.method || 'card',
      provider: dto.method === 'paypal' ? 'paypal' : 'stripe',
      status: PaymentStatus.PENDING,
    });

    await this.paymentRepo.save(payment);

    return {
      clientSecret: 'pi_stub_secret_123', // From Stripe API
      paymentId: payment.id,
    };
  }

  async confirmPayment(paymentId: string) {
    const payment = await this.paymentRepo.findOne({ where: { id: paymentId } });
    if (!payment) throw new BadRequestException('Pago no encontrado');

    payment.status = PaymentStatus.COMPLETED;
    await this.paymentRepo.save(payment);

    // Kafka event stub to notify other services
    this.logger.log(`Kafka emit: payment.completed paymentId=${paymentId}`);

    return payment;
  }

  async processRefund(paymentId: string) {
    const payment = await this.paymentRepo.findOne({ where: { id: paymentId } });
    if (!payment) throw new BadRequestException('Pago no encontrado');

    // Stub for Stripe refund
    payment.status = PaymentStatus.REFUNDED;
    payment.refundedAmount = payment.amount;
    await this.paymentRepo.save(payment);

    this.logger.log(`Kafka emit: payment.refunded paymentId=${paymentId}`);

    return payment;
  }

  async getWalletBalance(userId: string) {
    const result = await this.walletRepo
      .createQueryBuilder('w')
      .select('SUM(CASE WHEN type = \'credit\' THEN amount ELSE -amount END)', 'balance')
      .where('w.user_id = :userId', { userId })
      .getRawOne();

    return { balance: Number(result.balance) || 0 };
  }

  async topupWallet(userId: string, amount: number) {
    return this.dataSource.transaction(async (manager) => {
      const balanceObj = await this.getWalletBalance(userId);
      const newBalance = balanceObj.balance + amount;

      const tx = manager.create(WalletTransaction, {
        userId,
        type: 'credit',
        amount,
        balanceAfter: newBalance,
        description: 'Recarga de wallet',
      });

      return manager.save(tx);
    });
  }

  async getHistory(userId: string) {
    return this.paymentRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }
}

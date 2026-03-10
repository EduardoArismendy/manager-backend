import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { NotificationsService } from './notifications.service';

@Controller()
export class NotificationsConsumer {
  private readonly logger = new Logger(NotificationsConsumer.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @MessagePattern('food.order.confirmed')
  async onOrderConfirmed(@Payload() event: any) {
    this.logger.log(`Consumed food.order.confirmed: ${JSON.stringify(event)}`);
    
    // In real app, we'd fetch the user's FCM token and email from DB
    await Promise.all([
      this.notificationsService.sendPushNotification(event.customerId, {
        title: '¡Pedido confirmado! 🎉',
        body: `Tu pedido de ${event.restaurantName} fue confirmado`,
      }),
      this.notificationsService.sendEmail(event.customerEmail, 'd-ORDER_CONFIRMED', {
        orderNumber: event.orderNumber,
      }),
    ]);
  }

  @MessagePattern('payment.failed')
  async onPaymentFailed(@Payload() event: any) {
    this.logger.log(`Consumed payment.failed: ${JSON.stringify(event)}`);
    await this.notificationsService.sendPushNotification(event.userId, {
      title: 'Problema con tu pago ⚠️',
      body: 'Tu pago fue rechazado. Por favor intenta con otro método.',
    });
  }
}

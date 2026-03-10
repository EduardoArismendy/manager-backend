import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { TrackingService } from './tracking.service';
import { AuthService } from '../auth/auth.service';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/tracking',
})
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(TrackingGateway.name);

  constructor(
    private readonly trackingService: TrackingService,
    private readonly authService: AuthService,
  ) {}

  async handleConnection(client: Socket) {
    // Basic stub for socket auth. In a real app we'd decode token here
    const token = client.handshake.auth.token;
    if (!token) {
      client.disconnect();
      return;
    }
    
    try {
      // Stub: decode token
      // const user = await this.authService.verifyToken(token);
      client.data.userId = 'stub-user-id';
      client.data.role = 'customer'; // or 'driver'
      this.logger.log(`Client connected: ${client.id} (User: ${client.data.userId})`);
    } catch (err) {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('subscribe:order')
  async subscribeToOrder(client: Socket, orderId: string) {
    const room = `order:${orderId}`;
    await client.join(room);
    this.logger.log(`Client ${client.id} joined ${room}`);

    const lastLocation = await this.trackingService.getLastDriverLocation(orderId);
    if (lastLocation) {
      client.emit('driver:location', lastLocation);
    }
  }

  @SubscribeMessage('driver:location')
  async updateDriverLocation(client: Socket, payload: any) {
    // Secure: verify driver role
    // if (client.data.role !== 'driver') return;

    await this.trackingService.saveLocation({
      driverId: client.data.userId,
      orderId: payload.orderId,
      lat: payload.lat,
      lng: payload.lng,
      heading: payload.heading,
      speed: payload.speed,
    });

    const rootRoom = `order:${payload.orderId}`;
    this.server.to(rootRoom).emit('driver:location', {
      lat: payload.lat,
      lng: payload.lng,
      heading: payload.heading,
      eta: 15, // Stub: actual maps ETA
    });
  }
}

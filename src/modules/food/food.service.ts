import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Restaurant } from './entities/restaurant.entity';
import { Product } from './entities/product.entity';
import { FoodOrder, OrderStatus } from './entities/food-order.entity';

export interface FindNearbyParams {
  lng: number;
  lat: number;
  radiusKm?: number;
  categoryIds?: string[];
  limit?: number;
  offset?: number;
}

@Injectable()
export class FoodService {
  private readonly logger = new Logger(FoodService.name);

  constructor(
    @InjectRepository(Restaurant)
    private readonly restaurantRepo: Repository<Restaurant>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(FoodOrder)
    private readonly orderRepo: Repository<FoodOrder>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  // ── Restaurants ──────────────────────────────────────────

  async findNearbyRestaurants(params: FindNearbyParams) {
    const { lng, lat, radiusKm = 5, categoryIds, limit = 20, offset = 0 } = params;

    // PostGIS geospatial query
    const results = await this.dataSource.query(
      `SELECT r.*,
              ST_Distance(
                ST_MakePoint(r.longitude, r.latitude)::geography,
                ST_MakePoint($1, $2)::geography
              ) / 1000 AS distance_km
       FROM restaurants r
       WHERE ST_DWithin(
               ST_MakePoint(r.longitude, r.latitude)::geography,
               ST_MakePoint($1, $2)::geography,
               $3 * 1000
             )
         AND r.status = 'active'
         AND ($4::uuid[] IS NULL OR r.category_ids && $4::uuid[])
       ORDER BY distance_km ASC, r.rating DESC
       LIMIT $5 OFFSET $6`,
      [lng, lat, radiusKm, categoryIds ?? null, limit, offset],
    );
    return results;
  }

  async findRestaurantById(id: string): Promise<Restaurant> {
    const restaurant = await this.restaurantRepo.findOne({ where: { id } });
    if (!restaurant) throw new NotFoundException('Restaurante no encontrado');
    return restaurant;
  }

  async createRestaurant(ownerId: string, data: Partial<Restaurant>): Promise<Restaurant> {
    const slug = data.name
      ?.toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
    const restaurant = this.restaurantRepo.create({ ...data, ownerId, slug });
    return this.restaurantRepo.save(restaurant);
  }

  async updateRestaurant(id: string, ownerId: string, data: Partial<Restaurant>): Promise<Restaurant> {
    const restaurant = await this.findRestaurantById(id);
    Object.assign(restaurant, data);
    return this.restaurantRepo.save(restaurant);
  }

  // ── Products / Menu ────────────────────────────────────────

  async getRestaurantMenu(restaurantId: string) {
    return this.productRepo.find({
      where: { restaurantId, isAvailable: true },
      order: { sortOrder: 'ASC', name: 'ASC' },
    });
  }

  async createProduct(restaurantId: string, data: Partial<Product>): Promise<Product> {
    const product = this.productRepo.create({ ...data, restaurantId });
    return this.productRepo.save(product);
  }

  async updateProduct(id: string, data: Partial<Product>): Promise<Product> {
    await this.productRepo.update(id, data);
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return product;
  }

  // ── Orders ────────────────────────────────────────────────

  async createOrder(customerId: string, dto: {
    restaurantId: string;
    items: Array<{ productId: string; quantity: number; customizations?: any }>;
    deliveryAddress: any;
    couponCode?: string;
    specialInstructions?: string;
  }): Promise<FoodOrder> {
    return this.dataSource.transaction(async (manager) => {
      // 1. Validate restaurant
      const restaurant = await manager.findOne(Restaurant, {
        where: { id: dto.restaurantId, status: 'active' },
      });
      if (!restaurant) throw new NotFoundException('Restaurante no disponible');

      // 2. Validate + price items (always from backend — never trust client prices)
      const resolvedItems: any[] = [];
      let subtotal = 0;
      for (const item of dto.items) {
        const product = await manager.findOne(Product, {
          where: { id: item.productId, restaurantId: dto.restaurantId, isAvailable: true },
        });
        if (!product) throw new NotFoundException(`Producto ${item.productId} no disponible`);
        const totalPrice = Number(product.price) * item.quantity;
        subtotal += totalPrice;
        resolvedItems.push({
          productId: product.id,
          productName: product.name,
          productImage: product.imageUrl,
          quantity: item.quantity,
          unitPrice: Number(product.price),
          totalPrice,
          customizations: item.customizations,
        });
      }

      const total = subtotal + Number(restaurant.deliveryFee);
      const orderNumber = `ORD-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

      // 3. Persist order
      const order = manager.create(FoodOrder, {
        orderNumber,
        customerId,
        restaurantId: dto.restaurantId,
        items: resolvedItems,
        subtotal,
        deliveryFee: Number(restaurant.deliveryFee),
        total,
        deliveryAddress: dto.deliveryAddress,
        specialInstructions: dto.specialInstructions,
        couponCode: dto.couponCode,
        status: OrderStatus.PENDING,
      });
      const saved = await manager.save(order);

      // 4. Kafka event (stub — would use KafkaProducer)
      this.logger.log(`Kafka emit: food.order.created orderId=${saved.id}`);
      // await this.kafkaProducer.emit('food.order.created', { orderId: saved.id, ... });

      return saved;
    });
  }

  async getCustomerOrders(customerId: string, page = 1, limit = 20) {
    const [data, total] = await this.orderRepo.findAndCount({
      where: { customerId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data, meta: { page, limit, total } };
  }

  async getOrderById(id: string): Promise<FoodOrder> {
    const order = await this.orderRepo.findOne({ where: { id } });
    if (!order) throw new NotFoundException('Orden no encontrada');
    return order;
  }

  async updateOrderStatus(id: string, status: OrderStatus): Promise<FoodOrder> {
    const order = await this.getOrderById(id);
    order.status = status;
    if (status === OrderStatus.DELIVERED) order.deliveredAt = new Date();
    if (status === OrderStatus.CANCELLED) order.cancelledAt = new Date();
    return this.orderRepo.save(order);
  }

  async cancelOrder(id: string, customerId: string, reason?: string): Promise<FoodOrder> {
    const order = await this.getOrderById(id);
    if (order.customerId !== customerId) throw new NotFoundException('Orden no encontrada');
    if (![OrderStatus.PENDING, OrderStatus.CONFIRMED].includes(order.status)) {
      throw new Error('No se puede cancelar una orden en este estado');
    }
    order.status = OrderStatus.CANCELLED;
    order.cancelledAt = new Date();
    order.cancellationReason = reason || '';
    return this.orderRepo.save(order);
  }

  async getRestaurantOrders(restaurantId: string, page = 1, limit = 20) {
    const [data, total] = await this.orderRepo.findAndCount({
      where: { restaurantId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data, meta: { page, limit, total } };
  }
}

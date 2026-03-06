# ⚙️ Plan de Desarrollo Backend — `manager-backend`

> **Para agente IA**: Plan de ejecución completo, ordenado y autocontenido para construir el backend de **Manager**, una super-app O2O (Online-to-Offline). Ejecuta cada sección en orden estricto. Todo el código es production-ready con las mejores prácticas actuales (2025).

---

## 📋 Índice

1. [Visión General del Sistema](#1-visión-general-del-sistema)
2. [Stack Tecnológico](#2-stack-tecnológico)
3. [Arquitectura del Sistema](#3-arquitectura-del-sistema)
4. [Estructura del Proyecto](#4-estructura-del-proyecto)
5. [Base de Datos y Modelos](#5-base-de-datos-y-modelos)
6. [Microservicios](#6-microservicios)
7. [API Gateway](#7-api-gateway)
8. [Autenticación y Autorización](#8-autenticación-y-autorización)
9. [Tiempo Real (WebSockets)](#9-tiempo-real-websockets)
10. [Mensajería y Eventos](#10-mensajería-y-eventos)
11. [Integraciones Externas](#11-integraciones-externas)
12. [Infraestructura y DevOps](#12-infraestructura-y-devops)
13. [Seguridad](#13-seguridad)
14. [Observabilidad](#14-observabilidad)
15. [Testing](#15-testing)
16. [Roadmap de Implementación](#16-roadmap-de-implementación)

---

## 1. Visión General del Sistema

### Descripción
**Manager Backend** es el núcleo de servicios que alimenta la super-app O2O. Está diseñado como una arquitectura de **microservicios** con comunicación asíncrona entre servicios, una API Gateway unificada hacia los clientes y alta disponibilidad para soportar los picos de demanda propios del comercio local.

### Verticales de Negocio

| Vertical | Descripción |
|---|---|
| 🍔 **Food Delivery** | Gestión de restaurantes, menús, pedidos y delivery |
| 📦 **Logística** | Envíos urbanos, cotización, rutas y tracking |
| 🏨 **Hoteles** | Inventario de habitaciones, reservas, tarifas dinámicas |
| ✈️ **Viajes** | Paquetes, vuelos, experiencias y reservas turísticas |

### Principios de Diseño

- **API-First**: Contratos OpenAPI definidos antes del código
- **Event-Driven**: Comunicación asíncrona entre servicios vía message broker
- **12-Factor App**: Configuración por entorno, sin estado en los procesos
- **Zero-Trust**: Cada servicio valida tokens; nunca se confía en la red interna
- **Observability-First**: Logs estructurados, métricas y trazas desde el día 1

---

## 2. Stack Tecnológico

### Runtime y Framework

```
Runtime:          Node.js 22 LTS
Framework:        NestJS 11 (TypeScript-first, modular)
Lenguaje:         TypeScript 5.x (strict mode)
Validación:       class-validator + class-transformer
Documentación:    Swagger/OpenAPI 3.1 (@nestjs/swagger)
```

### Bases de Datos

```
Principal (relacional):   PostgreSQL 16      — Órdenes, usuarios, reservas
Caché y sesiones:         Redis 7.2          — Cache, rate limiting, sesiones
Búsqueda:                 Elasticsearch 8.x  — Búsqueda de restaurantes/hoteles
Tiempo real / Geoespacial:MongoDB 7.x        — Tracking de drivers, logs de eventos
Almacenamiento objetos:   AWS S3 / MinIO     — Imágenes, documentos, assets
```

### Mensajería y Comunicación

```
Message Broker:     Apache Kafka 3.7     — Eventos de negocio críticos
Cache Pub/Sub:      Redis Pub/Sub        — Eventos ligeros en tiempo real
WebSockets:         Socket.IO 4.x        — Tracking en tiempo real al cliente
```

### Infraestructura

```
Contenedores:       Docker + Docker Compose (dev) / Kubernetes (prod)
Registry:           AWS ECR / Docker Hub
Orquestación:       Kubernetes (EKS en AWS)
API Gateway:        Kong Gateway / AWS API Gateway
CI/CD:              GitHub Actions
IaC:                Terraform + Helm Charts
```

### ORM y Migraciones

```
ORM:                TypeORM 0.3.x (con DataSource)
Migraciones:        TypeORM Migrations (versionadas y reversibles)
Seed:               Seeder custom con TypeORM
```

---

## 3. Arquitectura del Sistema

### Diagrama de Alto Nivel

```
┌──────────────────────────────────────────────────────────┐
│                      CLIENTES                            │
│   Flutter App (iOS/Android)  │  Flutter Web (Admin)      │
└─────────────────┬────────────┴──────────────┬────────────┘
                  │                           │
                  ▼                           ▼
┌─────────────────────────────────────────────────────────┐
│                    API GATEWAY (Kong)                    │
│   Rate Limiting │ Auth JWT │ Routing │ Load Balancing    │
└──┬──────┬──────┬──────┬──────┬───────┬──────────────────┘
   │      │      │      │      │       │
   ▼      ▼      ▼      ▼      ▼       ▼
┌─────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌──────┐
│Auth │ │Food│ │Logi│ │Hote│ │Trav│ │Notif │   MICROSERVICIOS
│ Svc │ │ Svc│ │ Svc│ │ Svc│ │ Svc│ │  Svc │
└──┬──┘ └──┬─┘ └──┬─┘ └──┬─┘ └──┬─┘ └──┬───┘
   │       │      │      │      │      │
   └───────┴──────┴──┬───┴──────┴──────┘
                     │
          ┌──────────▼──────────┐
          │    MESSAGE BROKER   │
          │       (Kafka)       │
          └──────────┬──────────┘
                     │
        ┌────────────┼─────────────┐
        ▼            ▼             ▼
  ┌──────────┐ ┌──────────┐ ┌──────────┐
  │ Tracking │ │ Payment  │ │Analytics │   SERVICIOS DE SOPORTE
  │   Svc    │ │   Svc    │ │   Svc    │
  └──────────┘ └──────────┘ └──────────┘
```

### Patrón de Comunicación

| Tipo | Tecnología | Cuándo usarlo |
|---|---|---|
| **Sincrónica** | REST (HTTP/HTTPS) | Cliente → Gateway → Servicio |
| **Asíncrona** | Kafka Topics | Eventos de negocio entre servicios |
| **Tiempo real** | Socket.IO | Driver location, order status al cliente |
| **Interna** | gRPC (futuro) | Comunicación inter-servicio de baja latencia |

---

## 4. Estructura del Proyecto

### Monorepo con NX o Turborepo

```
manager-backend/
├── apps/
│   ├── api-gateway/               # Kong config / BFF NestJS
│   ├── auth-service/              # Autenticación y usuarios
│   ├── food-service/              # Delivery de comida
│   ├── logistics-service/         # Envíos y mensajería
│   ├── hotel-service/             # Reservas de hoteles
│   ├── travel-service/            # Viajes y paquetes
│   ├── payment-service/           # Pagos y facturación
│   ├── notification-service/      # Push, Email, SMS
│   ├── tracking-service/          # Geolocalización en tiempo real
│   └── analytics-service/         # Métricas y reportes
│
├── libs/
│   ├── common/                    # DTOs, interfaces y utilidades compartidas
│   │   ├── src/
│   │   │   ├── decorators/
│   │   │   ├── filters/           # Global exception filters
│   │   │   ├── guards/
│   │   │   ├── interceptors/
│   │   │   ├── pipes/
│   │   │   ├── dto/
│   │   │   └── interfaces/
│   ├── database/                  # Configuración TypeORM compartida
│   │   └── src/
│   │       ├── entities/
│   │       └── migrations/
│   └── kafka/                     # Kafka producers/consumers base
│       └── src/
│           ├── kafka.module.ts
│           ├── kafka.producer.ts
│           └── kafka.consumer.ts
│
├── docker/
│   ├── docker-compose.yml         # Dev environment completo
│   ├── docker-compose.test.yml
│   └── Dockerfile.base
│
├── k8s/                           # Kubernetes manifests
│   ├── base/
│   └── overlays/
│       ├── staging/
│       └── production/
│
├── terraform/                     # Infraestructura como código
│   ├── modules/
│   └── environments/
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── cd.yml
│
├── nx.json                        # O turbo.json
├── package.json
└── tsconfig.base.json
```

### Estructura Interna de cada Microservicio (NestJS)

```
auth-service/
├── src/
│   ├── main.ts                    # Bootstrap + Swagger setup
│   ├── app.module.ts
│   │
│   ├── config/
│   │   ├── app.config.ts
│   │   ├── database.config.ts
│   │   └── jwt.config.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.guard.ts
│   │   │   ├── strategies/
│   │   │   │   ├── jwt.strategy.ts
│   │   │   │   ├── google.strategy.ts
│   │   │   │   └── apple.strategy.ts
│   │   │   └── dto/
│   │   │       ├── login.dto.ts
│   │   │       ├── register.dto.ts
│   │   │       └── refresh-token.dto.ts
│   │   │
│   │   └── users/
│   │       ├── users.module.ts
│   │       ├── users.controller.ts
│   │       ├── users.service.ts
│   │       ├── users.repository.ts
│   │       ├── entities/
│   │       │   └── user.entity.ts
│   │       └── dto/
│   │           ├── create-user.dto.ts
│   │           └── update-user.dto.ts
│   │
│   └── common/
│       ├── filters/
│       ├── interceptors/
│       └── pipes/
│
├── test/
│   ├── unit/
│   └── e2e/
│
├── Dockerfile
├── .env.example
└── package.json
```

---

## 5. Base de Datos y Modelos

### PostgreSQL — Esquema Principal

#### Esquema `users`

```sql
-- users.users
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  phone         VARCHAR(20) UNIQUE,
  password_hash VARCHAR(255),
  first_name    VARCHAR(100) NOT NULL,
  last_name     VARCHAR(100) NOT NULL,
  avatar_url    VARCHAR(500),
  role          user_role NOT NULL DEFAULT 'customer',  -- customer | partner | driver | admin
  status        user_status NOT NULL DEFAULT 'active',  -- active | suspended | deleted
  oauth_provider VARCHAR(50),    -- google | apple | null
  oauth_id      VARCHAR(255),
  email_verified BOOLEAN DEFAULT FALSE,
  phone_verified BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- users.addresses
CREATE TABLE addresses (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label         VARCHAR(50),      -- 'Casa', 'Trabajo', etc.
  street        VARCHAR(255) NOT NULL,
  city          VARCHAR(100) NOT NULL,
  state         VARCHAR(100),
  country       VARCHAR(100) NOT NULL,
  zip_code      VARCHAR(20),
  latitude      DECIMAL(10, 8) NOT NULL,
  longitude     DECIMAL(11, 8) NOT NULL,
  is_default    BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- users.refresh_tokens
CREATE TABLE refresh_tokens (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash    VARCHAR(255) NOT NULL,
  device_id     VARCHAR(255),
  ip_address    INET,
  expires_at    TIMESTAMPTZ NOT NULL,
  revoked_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
```

#### Esquema `food`

```sql
-- food.restaurants
CREATE TABLE restaurants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        UUID NOT NULL REFERENCES users(id),
  name            VARCHAR(255) NOT NULL,
  slug            VARCHAR(255) UNIQUE NOT NULL,
  description     TEXT,
  logo_url        VARCHAR(500),
  cover_url       VARCHAR(500),
  phone           VARCHAR(20),
  email           VARCHAR(255),
  address_id      UUID REFERENCES addresses(id),
  latitude        DECIMAL(10, 8),
  longitude       DECIMAL(11, 8),
  category_ids    UUID[],
  rating          DECIMAL(3, 2) DEFAULT 0,
  review_count    INTEGER DEFAULT 0,
  min_order       DECIMAL(10, 2) DEFAULT 0,
  delivery_fee    DECIMAL(10, 2) DEFAULT 0,
  estimated_time  INTEGER,           -- minutos
  is_open         BOOLEAN DEFAULT FALSE,
  status          VARCHAR(20) DEFAULT 'active',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- food.products
CREATE TABLE products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  category_id     UUID,
  name            VARCHAR(255) NOT NULL,
  description     TEXT,
  image_url       VARCHAR(500),
  price           DECIMAL(10, 2) NOT NULL,
  compare_price   DECIMAL(10, 2),    -- precio tachado
  sku             VARCHAR(100),
  is_available    BOOLEAN DEFAULT TRUE,
  sort_order      INTEGER DEFAULT 0,
  tags            TEXT[],
  nutritional_info JSONB,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- food.orders
CREATE TABLE orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number    VARCHAR(20) UNIQUE NOT NULL,  -- ORD-2025-000001
  customer_id     UUID NOT NULL REFERENCES users(id),
  restaurant_id   UUID NOT NULL REFERENCES restaurants(id),
  driver_id       UUID REFERENCES users(id),
  status          order_status NOT NULL DEFAULT 'pending',
  -- pending | confirmed | preparing | ready | picked_up | on_the_way | delivered | cancelled
  delivery_address JSONB NOT NULL,
  subtotal        DECIMAL(10, 2) NOT NULL,
  delivery_fee    DECIMAL(10, 2) NOT NULL,
  discount        DECIMAL(10, 2) DEFAULT 0,
  tax             DECIMAL(10, 2) DEFAULT 0,
  total           DECIMAL(10, 2) NOT NULL,
  payment_method  VARCHAR(50),
  payment_status  VARCHAR(20) DEFAULT 'pending',
  coupon_code     VARCHAR(50),
  special_instructions TEXT,
  estimated_delivery  TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,
  cancelled_at    TIMESTAMPTZ,
  cancellation_reason TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- food.order_items
CREATE TABLE order_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id      UUID NOT NULL REFERENCES products(id),
  product_name    VARCHAR(255) NOT NULL,  -- snapshot
  product_image   VARCHAR(500),
  quantity        INTEGER NOT NULL,
  unit_price      DECIMAL(10, 2) NOT NULL,
  total_price     DECIMAL(10, 2) NOT NULL,
  customizations  JSONB            -- extras, variantes, notas
);
```

#### Esquema `logistics`

```sql
CREATE TABLE shipments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_number VARCHAR(20) UNIQUE NOT NULL,
  sender_id       UUID NOT NULL REFERENCES users(id),
  driver_id       UUID REFERENCES users(id),
  origin          JSONB NOT NULL,     -- { address, lat, lng, contact }
  destination     JSONB NOT NULL,
  package_type    VARCHAR(50),        -- document | small | medium | large | fragile
  weight_kg       DECIMAL(6, 2),
  status          shipment_status NOT NULL DEFAULT 'requested',
  price           DECIMAL(10, 2),
  estimated_time  INTEGER,
  pickup_at       TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,
  signature_url   VARCHAR(500),
  proof_photo_url VARCHAR(500),
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
```

#### Esquema `hotels`

```sql
CREATE TABLE hotels (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(255) NOT NULL,
  slug            VARCHAR(255) UNIQUE NOT NULL,
  description     TEXT,
  stars           SMALLINT CHECK (stars BETWEEN 1 AND 5),
  address_id      UUID REFERENCES addresses(id),
  latitude        DECIMAL(10, 8),
  longitude       DECIMAL(11, 8),
  amenities       TEXT[],
  images          JSONB,
  check_in_time   TIME DEFAULT '14:00',
  check_out_time  TIME DEFAULT '12:00',
  rating          DECIMAL(3, 2) DEFAULT 0,
  review_count    INTEGER DEFAULT 0,
  status          VARCHAR(20) DEFAULT 'active',
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE room_types (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id        UUID NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  name            VARCHAR(100) NOT NULL,
  description     TEXT,
  capacity        SMALLINT NOT NULL,
  base_price      DECIMAL(10, 2) NOT NULL,
  amenities       TEXT[],
  images          JSONB,
  total_rooms     INTEGER NOT NULL
);

CREATE TABLE hotel_bookings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_number  VARCHAR(20) UNIQUE NOT NULL,
  customer_id     UUID NOT NULL REFERENCES users(id),
  hotel_id        UUID NOT NULL REFERENCES hotels(id),
  room_type_id    UUID NOT NULL REFERENCES room_types(id),
  check_in        DATE NOT NULL,
  check_out       DATE NOT NULL,
  guests          SMALLINT NOT NULL,
  nights          SMALLINT NOT NULL,
  price_per_night DECIMAL(10, 2) NOT NULL,
  total           DECIMAL(10, 2) NOT NULL,
  status          VARCHAR(20) DEFAULT 'confirmed',
  payment_status  VARCHAR(20) DEFAULT 'pending',
  special_requests TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

#### Esquema `payments`

```sql
CREATE TABLE payments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id        UUID NOT NULL,     -- order_id / booking_id / shipment_id
  reference_type      VARCHAR(50) NOT NULL, -- food_order | hotel_booking | shipment | travel_booking
  user_id             UUID NOT NULL REFERENCES users(id),
  amount              DECIMAL(10, 2) NOT NULL,
  currency            CHAR(3) DEFAULT 'USD',
  method              VARCHAR(50) NOT NULL,  -- card | paypal | wallet | cash
  provider            VARCHAR(50),           -- stripe | paypal
  provider_payment_id VARCHAR(255),
  provider_charge_id  VARCHAR(255),
  status              payment_status DEFAULT 'pending',
  -- pending | processing | completed | failed | refunded | partially_refunded
  metadata            JSONB,
  failure_reason      TEXT,
  refunded_amount     DECIMAL(10, 2) DEFAULT 0,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE wallet_transactions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id),
  type            VARCHAR(20) NOT NULL,  -- credit | debit
  amount          DECIMAL(10, 2) NOT NULL,
  balance_after   DECIMAL(10, 2) NOT NULL,
  description     VARCHAR(255),
  reference_id    UUID,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### Índices críticos de rendimiento

```sql
-- Búsqueda geoespacial de restaurantes
CREATE INDEX idx_restaurants_location ON restaurants USING GIST (
  point(longitude, latitude)
);

-- Órdenes por cliente y estado
CREATE INDEX idx_orders_customer_status ON orders (customer_id, status, created_at DESC);

-- Búsqueda de disponibilidad hotelera
CREATE INDEX idx_hotel_bookings_dates ON hotel_bookings (room_type_id, check_in, check_out)
  WHERE status NOT IN ('cancelled');

-- Pagos por referencia
CREATE INDEX idx_payments_reference ON payments (reference_id, reference_type);
```

### MongoDB — Colecciones de Tracking

```javascript
// Colección: driver_locations
{
  _id: ObjectId,
  driver_id: String,          // UUID del driver
  order_id: String,           // UUID de la orden activa
  location: {
    type: "Point",
    coordinates: [lng, lat]   // GeoJSON
  },
  heading: Number,            // grados (0-360)
  speed: Number,              // km/h
  accuracy: Number,           // metros
  timestamp: ISODate
}
// Índice TTL: expira a los 24h
// Índice 2dsphere en location

// Colección: order_events (audit trail)
{
  _id: ObjectId,
  order_id: String,
  event_type: String,         // status_changed | location_updated | message_sent
  actor_id: String,
  actor_role: String,
  payload: Object,
  timestamp: ISODate
}
```

---

## 6. Microservicios

### 6.1 Auth Service — Puerto 3001

**Responsabilidades:**
- Registro y login (email/contraseña, Google, Apple)
- Emisión y renovación de JWT (access + refresh tokens)
- Verificación OTP por SMS (Twilio)
- Gestión de sesiones y revocación de tokens

**Endpoints:**

```
POST   /auth/register              Registro con email
POST   /auth/login                 Login con email
POST   /auth/login/google          OAuth Google
POST   /auth/login/apple           OAuth Apple
POST   /auth/refresh               Renovar access token
POST   /auth/logout                Revocar refresh token
POST   /auth/otp/send              Enviar OTP al teléfono
POST   /auth/otp/verify            Verificar OTP
POST   /auth/password/forgot       Solicitar reset
POST   /auth/password/reset        Aplicar reset
GET    /auth/me                    Perfil del usuario autenticado
PATCH  /auth/me                    Actualizar perfil
```

**Implementación clave — JWT:**

```typescript
// auth.service.ts
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService,
  ) {}

  async login(dto: LoginDto): Promise<TokenPairDto> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    return this.generateTokenPair(user);
  }

  async generateTokenPair(user: User): Promise<TokenPairDto> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, { expiresIn: '15m' }),
      this.jwtService.signAsync({ sub: user.id }, { expiresIn: '30d' }),
    ]);

    const tokenHash = await bcrypt.hash(refreshToken, 10);
    await this.usersService.saveRefreshToken(user.id, tokenHash);

    return { accessToken, refreshToken, expiresIn: 900 };
  }

  async refreshTokens(refreshToken: string): Promise<TokenPairDto> {
    try {
      const { sub } = await this.jwtService.verifyAsync(refreshToken);
      const user = await this.usersService.findById(sub);
      const stored = await this.usersService.getRefreshToken(sub);

      if (!stored || !(await bcrypt.compare(refreshToken, stored.tokenHash))) {
        throw new UnauthorizedException('Token inválido o revocado');
      }

      await this.usersService.revokeRefreshToken(stored.id);
      return this.generateTokenPair(user);
    } catch {
      throw new UnauthorizedException('Token inválido');
    }
  }
}
```

---

### 6.2 Food Service — Puerto 3002

**Responsabilidades:**
- CRUD de restaurantes y menús (para partners)
- Búsqueda geoespacial de restaurantes cercanos
- Gestión de órdenes de food delivery
- Publicación de eventos de orden a Kafka

**Endpoints:**

```
# Pública / Cliente
GET    /food/restaurants               Listar restaurantes cercanos
GET    /food/restaurants/:id           Detalle de restaurante
GET    /food/restaurants/:id/products  Menú por categorías
GET    /food/categories                Categorías disponibles

# Órdenes (cliente autenticado)
POST   /food/orders                    Crear orden
GET    /food/orders                    Mis órdenes
GET    /food/orders/:id                Detalle de orden
POST   /food/orders/:id/cancel         Cancelar orden
POST   /food/orders/:id/rate           Calificar orden

# Partner (rol: partner)
POST   /food/restaurants               Crear restaurante
PATCH  /food/restaurants/:id           Actualizar restaurante
POST   /food/restaurants/:id/products  Crear producto
PATCH  /food/products/:id              Actualizar producto
GET    /food/restaurants/:id/orders    Órdenes del restaurante
PATCH  /food/orders/:id/status         Actualizar estado de orden
```

**Búsqueda geoespacial:**

```typescript
// restaurants.repository.ts
async findNearby(params: FindNearbyParams): Promise<Restaurant[]> {
  return this.dataSource.query(`
    SELECT r.*,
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
    LIMIT $5 OFFSET $6
  `, [params.lng, params.lat, params.radiusKm, params.categoryIds, params.limit, params.offset]);
}
```

**Flujo de creación de orden:**

```typescript
// orders.service.ts
async createOrder(customerId: string, dto: CreateOrderDto): Promise<Order> {
  return this.dataSource.transaction(async (manager) => {
    // 1. Validar restaurante activo
    const restaurant = await this.restaurantRepo.findActiveById(dto.restaurantId);
    if (!restaurant) throw new NotFoundException('Restaurante no disponible');

    // 2. Validar y calcular precios (siempre desde el backend, nunca confiar en el cliente)
    const items = await this.validateAndPriceItems(dto.items);
    const subtotal = items.reduce((sum, i) => sum + i.totalPrice, 0);
    const total = subtotal + restaurant.deliveryFee - (dto.discount ?? 0);

    // 3. Validar cupón si aplica
    if (dto.couponCode) {
      await this.couponService.validateAndApply(dto.couponCode, customerId, total);
    }

    // 4. Crear orden
    const order = manager.create(Order, {
      orderNumber: await this.generateOrderNumber(),
      customerId,
      restaurantId: dto.restaurantId,
      items,
      subtotal,
      deliveryFee: restaurant.deliveryFee,
      total,
      deliveryAddress: dto.deliveryAddress,
      specialInstructions: dto.specialInstructions,
      status: OrderStatus.PENDING,
    });
    await manager.save(order);

    // 5. Publicar evento a Kafka
    await this.kafkaProducer.emit('food.order.created', {
      orderId: order.id,
      restaurantId: order.restaurantId,
      customerId: order.customerId,
      total: order.total,
      timestamp: new Date().toISOString(),
    });

    return order;
  });
}
```

---

### 6.3 Logistics Service — Puerto 3003

**Responsabilidades:**
- Cotización de envíos en tiempo real (por distancia + peso + tipo)
- Gestión de recolecciones y entregas
- Asignación de drivers disponibles
- Seguimiento de paquetes

**Endpoints:**

```
POST   /logistics/quote              Cotizar envío
POST   /logistics/shipments          Crear envío
GET    /logistics/shipments          Mis envíos
GET    /logistics/shipments/:id      Detalle de envío
GET    /logistics/shipments/:tracking Tracking por número
POST   /logistics/shipments/:id/cancel Cancelar envío

# Driver
GET    /logistics/driver/available-shipments  Envíos disponibles
POST   /logistics/driver/shipments/:id/accept Aceptar envío
PATCH  /logistics/driver/shipments/:id/status Actualizar estado
POST   /logistics/driver/shipments/:id/proof  Subir foto de entrega
```

**Motor de cotización:**

```typescript
// quote.service.ts
async calculateQuote(dto: QuoteRequestDto): Promise<QuoteResponseDto> {
  const distanceKm = await this.mapsService.calculateDistance(
    dto.originLatLng,
    dto.destinationLatLng,
  );

  const baseRates = {
    document: { base: 3.0,  perKm: 0.8 },
    small:    { base: 4.5,  perKm: 1.0 },
    medium:   { base: 6.0,  perKm: 1.3 },
    large:    { base: 9.0,  perKm: 1.8 },
    fragile:  { base: 8.0,  perKm: 1.5 },
  };

  const rate = baseRates[dto.packageType];
  const basePrice = rate.base + (distanceKm * rate.perKm);

  return {
    options: [
      { type: 'express',  label: 'Express (1-2h)',   price: basePrice * 1.5,  estimatedMinutes: 90 },
      { type: 'standard', label: 'Estándar (3-5h)',  price: basePrice,        estimatedMinutes: 240 },
      { type: 'economy',  label: 'Económico (24h)',  price: basePrice * 0.7,  estimatedMinutes: 1440 },
    ],
    distanceKm,
  };
}
```

---

### 6.4 Hotel Service — Puerto 3004

**Responsabilidades:**
- Búsqueda de hoteles con filtros y disponibilidad
- Sistema de disponibilidad en tiempo real (inventario de habitaciones)
- Gestión de reservas con bloqueo optimista
- Tarifas dinámicas por temporada

**Endpoints:**

```
GET    /hotels                        Buscar hoteles
GET    /hotels/:id                    Detalle de hotel
GET    /hotels/:id/availability       Disponibilidad por fechas
GET    /hotels/:id/rooms              Tipos de habitación
POST   /hotels/bookings               Crear reserva
GET    /hotels/bookings               Mis reservas
GET    /hotels/bookings/:id           Detalle de reserva
POST   /hotels/bookings/:id/cancel    Cancelar reserva
```

**Verificación de disponibilidad:**

```typescript
// availability.service.ts
async checkAvailability(roomTypeId: string, checkIn: Date, checkOut: Date): Promise<AvailabilityResult> {
  const roomType = await this.roomTypeRepo.findById(roomTypeId);

  const bookedCount = await this.dataSource.query(`
    SELECT COUNT(*) as booked
    FROM hotel_bookings
    WHERE room_type_id = $1
      AND status NOT IN ('cancelled')
      AND check_in < $3
      AND check_out > $2
  `, [roomTypeId, checkIn, checkOut]);

  const available = roomType.totalRooms - Number(bookedCount[0].booked);

  return {
    available: available > 0,
    remainingRooms: Math.max(0, available),
    pricePerNight: await this.pricingService.getDynamicPrice(roomType, checkIn, checkOut),
  };
}
```

---

### 6.5 Travel Service — Puerto 3005

**Responsabilidades:**
- Catálogo de paquetes turísticos
- Integración con GDS (Amadeus/Sabre) para vuelos
- Gestión de reservas de viaje
- Experiencias locales por destino

**Endpoints:**

```
GET    /travel/packages              Listar paquetes
GET    /travel/packages/:id          Detalle de paquete
POST   /travel/flights/search        Buscar vuelos
GET    /travel/experiences           Experiencias por destino
POST   /travel/bookings              Crear reserva de viaje
GET    /travel/bookings              Mis reservas
GET    /travel/bookings/:id          Detalle
POST   /travel/bookings/:id/cancel   Cancelar
```

**Integración con Amadeus (vuelos):**

```typescript
// amadeus.service.ts
@Injectable()
export class AmadeusService {
  private client: Amadeus;

  constructor(private readonly configService: ConfigService) {
    this.client = new Amadeus({
      clientId: configService.get('AMADEUS_CLIENT_ID'),
      clientSecret: configService.get('AMADEUS_CLIENT_SECRET'),
      hostname: configService.get('AMADEUS_ENV'), // 'test' | 'production'
    });
  }

  async searchFlights(dto: FlightSearchDto): Promise<FlightOffer[]> {
    const response = await this.client.shopping.flightOffersSearch.get({
      originLocationCode: dto.origin,
      destinationLocationCode: dto.destination,
      departureDate: dto.departureDate,
      returnDate: dto.returnDate,
      adults: dto.adults,
      currencyCode: 'USD',
      max: 20,
    });
    return this.mapToFlightOffers(response.data);
  }
}
```

---

### 6.6 Payment Service — Puerto 3006

**Responsabilidades:**
- Procesamiento de pagos con Stripe y PayPal
- Gestión de wallet interno (créditos)
- Reembolsos automáticos y manuales
- Registro de todas las transacciones (audit trail)

**Endpoints:**

```
POST   /payments/intent              Crear Payment Intent (Stripe)
POST   /payments/confirm             Confirmar pago
POST   /payments/paypal/order        Crear orden PayPal
POST   /payments/paypal/capture      Capturar pago PayPal
POST   /payments/refund              Iniciar reembolso
GET    /payments/history             Historial de pagos
GET    /payments/wallet              Saldo del wallet
POST   /payments/wallet/topup        Recargar wallet
```

**Flujo de pago con Stripe:**

```typescript
// stripe.service.ts
@Injectable()
export class StripeService {
  private stripe: Stripe;

  constructor(private readonly config: ConfigService) {
    this.stripe = new Stripe(config.get('STRIPE_SECRET_KEY'), { apiVersion: '2024-12-18.acacia' });
  }

  async createPaymentIntent(params: CreatePaymentIntentParams): Promise<Stripe.PaymentIntent> {
    return this.stripe.paymentIntents.create({
      amount: Math.round(params.amount * 100),  // Stripe trabaja en centavos
      currency: params.currency.toLowerCase(),
      customer: params.stripeCustomerId,
      metadata: {
        referenceId: params.referenceId,
        referenceType: params.referenceType,
        userId: params.userId,
      },
      automatic_payment_methods: { enabled: true },
    });
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    const event = this.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      this.config.get('STRIPE_WEBHOOK_SECRET'),
    );

    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSuccess(event.data.object as Stripe.PaymentIntent);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailure(event.data.object as Stripe.PaymentIntent);
        break;
      case 'charge.dispute.created':
        await this.handleDispute(event.data.object as Stripe.Dispute);
        break;
    }
  }
}
```

---

### 6.7 Notification Service — Puerto 3007

**Responsabilidades:**
- Push notifications vía Firebase Cloud Messaging
- Emails transaccionales vía SendGrid / AWS SES
- SMS vía Twilio
- Gestión de preferencias de notificación por usuario

**Consumidores de Kafka:**

```typescript
// notification.consumer.ts
@Controller()
export class NotificationConsumer {

  @EventPattern('food.order.confirmed')
  async onOrderConfirmed(@Payload() event: OrderConfirmedEvent) {
    await Promise.all([
      this.pushService.send(event.customerId, {
        title: '¡Pedido confirmado! 🎉',
        body: `Tu pedido de ${event.restaurantName} fue confirmado`,
        data: { type: 'order_update', orderId: event.orderId },
      }),
      this.emailService.send(event.customerEmail, 'order-confirmed', {
        orderNumber: event.orderNumber,
        restaurantName: event.restaurantName,
        estimatedTime: event.estimatedMinutes,
      }),
    ]);
  }

  @EventPattern('food.order.on_the_way')
  async onOrderOnTheWay(@Payload() event: OrderOnTheWayEvent) {
    await this.pushService.send(event.customerId, {
      title: '¡Tu pedido va en camino! 🛵',
      body: `${event.driverName} está llevando tu pedido`,
      data: { type: 'order_tracking', orderId: event.orderId },
    });
  }
}
```

---

### 6.8 Tracking Service — Puerto 3008

**Responsabilidades:**
- Recibir actualizaciones de ubicación de drivers (alta frecuencia)
- Emitir posiciones en tiempo real a clientes vía Socket.IO
- Calcular ETA dinámico con tráfico
- Persistir historial de rutas en MongoDB

**Implementación Socket.IO:**

```typescript
// tracking.gateway.ts
@WebSocketGateway({ cors: true, namespace: '/tracking' })
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {

  @WebSocketServer() server: Server;

  async handleConnection(client: Socket) {
    const token = client.handshake.auth.token;
    const user = await this.authService.verifyToken(token);
    if (!user) return client.disconnect();
    client.data.userId = user.id;
    client.data.role = user.role;
  }

  // Cliente se suscribe a una orden
  @SubscribeMessage('subscribe:order')
  async subscribeToOrder(client: Socket, orderId: string) {
    await client.join(`order:${orderId}`);
    const lastLocation = await this.trackingService.getLastDriverLocation(orderId);
    if (lastLocation) client.emit('driver:location', lastLocation);
  }

  // Driver envía su ubicación
  @SubscribeMessage('driver:location')
  async updateDriverLocation(client: Socket, payload: LocationPayload) {
    if (client.data.role !== 'driver') return;

    await this.trackingService.saveLocation({
      driverId: client.data.userId,
      orderId: payload.orderId,
      lat: payload.lat,
      lng: payload.lng,
      heading: payload.heading,
      speed: payload.speed,
    });

    // Broadcast a todos los clientes suscritos a esta orden
    this.server.to(`order:${payload.orderId}`).emit('driver:location', {
      lat: payload.lat,
      lng: payload.lng,
      heading: payload.heading,
      eta: await this.mapsService.calculateEta(payload, payload.destinationLatLng),
    });
  }
}
```

---

## 7. API Gateway

### Configuración Kong

```yaml
# kong/kong.yml
_format_version: "3.0"

services:
  - name: auth-service
    url: http://auth-service:3001
    routes:
      - name: auth-routes
        paths: ["/api/v1/auth"]
        strip_path: false
    plugins:
      - name: rate-limiting
        config:
          minute: 20
          policy: local

  - name: food-service
    url: http://food-service:3002
    routes:
      - name: food-routes
        paths: ["/api/v1/food"]
    plugins:
      - name: jwt
      - name: rate-limiting
        config:
          minute: 100

  - name: tracking-service
    url: http://tracking-service:3008
    routes:
      - name: tracking-ws
        paths: ["/socket.io"]
        protocols: ["http", "https", "ws", "wss"]

plugins:
  - name: cors
    config:
      origins: ["https://manager.app", "https://admin.manager.app"]
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"]
      headers: ["Authorization", "Content-Type"]
      max_age: 3600

  - name: request-id
  - name: response-transformer
    config:
      add:
        headers: ["X-Powered-By: Manager API"]
```

---

## 8. Autenticación y Autorización

### Estrategia JWT + RBAC

```typescript
// common/guards/roles.guard.ts
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;

    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.includes(user.role);
  }
}

// Uso en controllers
@Roles(Role.PARTNER)
@UseGuards(JwtAuthGuard, RolesGuard)
@Patch('restaurants/:id')
async updateRestaurant(@Param('id') id: string, @Body() dto: UpdateRestaurantDto) { ... }
```

### Jerarquía de roles

```
admin   → Acceso total al sistema
partner → Gestiona sus propios restaurantes/hoteles
driver  → Acepta y ejecuta envíos/deliveries
customer → Consume servicios de la plataforma
```

---

## 9. Tiempo Real (WebSockets)

### Arquitectura de Rooms por entidad

```
Socket.IO Rooms:
  order:{orderId}         → Tracking de órdenes de comida
  shipment:{shipmentId}   → Tracking de envíos
  partner:{restaurantId}  → Nuevas órdenes para el restaurante
  driver:{driverId}       → Nuevas asignaciones para el driver
  admin:dashboard         → Métricas en tiempo real para admins
```

### Escalabilidad con Redis Adapter

```typescript
// main.ts de tracking-service
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';

const pubClient = createClient({ url: process.env.REDIS_URL });
const subClient = pubClient.duplicate();

await Promise.all([pubClient.connect(), subClient.connect()]);
io.adapter(createAdapter(pubClient, subClient));
// Con esto, múltiples instancias del servicio comparten el estado de rooms
```

---

## 10. Mensajería y Eventos

### Topología de Kafka

```
Topics:
  food.order.created          → Payment Service, Notification Service
  food.order.confirmed        → Notification Service, Tracking Service
  food.order.status_changed   → Notification Service
  food.order.completed        → Analytics Service, Wallet Service
  food.order.cancelled        → Payment Service (refund), Notification Service

  logistics.shipment.created  → Notification Service
  logistics.shipment.picked_up → Notification Service
  logistics.shipment.delivered → Payment Service, Notification Service

  payment.completed           → Food/Hotel/Logistics Services (confirmar orden)
  payment.failed              → Notification Service (avisar al cliente)
  payment.refunded            → Notification Service

  user.registered             → Notification Service (email bienvenida)
  driver.location.updated     → Tracking Service (buffer de alta frecuencia)
```

### Productor base

```typescript
// libs/kafka/kafka.producer.ts
@Injectable()
export class KafkaProducer implements OnApplicationShutdown {
  private producer: Producer;

  constructor(@Inject('KAFKA_CLIENT') private readonly kafka: Kafka) {
    this.producer = kafka.producer({ allowAutoTopicCreation: false });
  }

  async onModuleInit() {
    await this.producer.connect();
  }

  async emit<T>(topic: string, payload: T, key?: string): Promise<void> {
    await this.producer.send({
      topic,
      messages: [{
        key,
        value: JSON.stringify(payload),
        headers: {
          'event-type': topic,
          'timestamp': Date.now().toString(),
          'service': process.env.SERVICE_NAME,
        },
      }],
    });
  }

  async onApplicationShutdown() {
    await this.producer.disconnect();
  }
}
```

---

## 11. Integraciones Externas

| Servicio | Proveedor | Uso |
|---|---|---|
| **Pagos con tarjeta** | Stripe | PaymentIntents, Webhooks, Refunds |
| **Pagos alternativos** | PayPal | Orders API, Webhooks |
| **SMS / OTP** | Twilio | Verificación de teléfono, alertas |
| **Email** | SendGrid | Emails transaccionales y marketing |
| **Push Notifications** | Firebase FCM | Notificaciones móviles |
| **Mapas y rutas** | Google Maps Platform | Distance Matrix, Directions, Geocoding |
| **Vuelos** | Amadeus API | Flight search, booking |
| **Almacenamiento** | AWS S3 | Imágenes, documentos, comprobantes |
| **CDN** | CloudFront / Cloudflare | Assets estáticos |

---

## 12. Infraestructura y DevOps

### Docker Compose (Desarrollo)

```yaml
# docker/docker-compose.yml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: manager
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: manager_db
    ports: ["5432:5432"]
    volumes: [postgres_data:/var/lib/postgresql/data]

  redis:
    image: redis:7.2-alpine
    ports: ["6379:6379"]
    command: redis-server --appendonly yes

  mongodb:
    image: mongo:7-jammy
    ports: ["27017:27017"]
    volumes: [mongo_data:/data/db]

  kafka:
    image: confluentinc/cp-kafka:7.7.0
    environment:
      KAFKA_PROCESS_ROLES: broker,controller
      KAFKA_NODE_ID: 1
      KAFKA_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092
      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@kafka:9093
    ports: ["9092:9092"]

  elasticsearch:
    image: elasticsearch:8.14.0
    environment:
      discovery.type: single-node
      xpack.security.enabled: false
    ports: ["9200:9200"]

  kong:
    image: kong:3.7
    environment:
      KONG_DATABASE: "off"
      KONG_DECLARATIVE_CONFIG: /kong/kong.yml
    volumes: [./kong:/kong]
    ports: ["8000:8000", "8001:8001"]

volumes:
  postgres_data:
  mongo_data:
```

### Kubernetes — Deployment tipo

```yaml
# k8s/base/food-service/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: food-service
spec:
  replicas: 3
  selector:
    matchLabels:
      app: food-service
  template:
    metadata:
      labels:
        app: food-service
    spec:
      containers:
        - name: food-service
          image: manager/food-service:latest
          ports:
            - containerPort: 3002
          envFrom:
            - secretRef:
                name: food-service-secrets
            - configMapRef:
                name: food-service-config
          resources:
            requests:
              cpu: "100m"
              memory: "256Mi"
            limits:
              cpu: "500m"
              memory: "512Mi"
          livenessProbe:
            httpGet:
              path: /health
              port: 3002
            initialDelaySeconds: 10
            periodSeconds: 15
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 3002
            initialDelaySeconds: 5
            periodSeconds: 10
---
apiVersion: v1
kind: Service
metadata:
  name: food-service
spec:
  selector:
    app: food-service
  ports:
    - port: 3002
      targetPort: 3002
```

### Variables de Entorno por servicio

```bash
# .env.example (replicar por servicio)

# App
NODE_ENV=production
SERVICE_NAME=food-service
PORT=3002

# Base de datos
DATABASE_URL=postgresql://user:password@postgres:5432/manager_db
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10

# Redis
REDIS_URL=redis://redis:6379

# Kafka
KAFKA_BROKERS=kafka:9092
KAFKA_GROUP_ID=food-service-group

# JWT (compartido, provisto por el API Gateway o por variable)
JWT_SECRET=supersecretkey
JWT_EXPIRATION=15m

# AWS S3
AWS_BUCKET_NAME=manager-assets
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...

# Google Maps
GOOGLE_MAPS_API_KEY=...

# Stripe (solo payment-service)
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

## 13. Seguridad

### Medidas implementadas

| Área | Implementación |
|---|---|
| **Autenticación** | JWT con rotación de refresh tokens + detección de reuso |
| **Autorización** | RBAC con guards en cada endpoint |
| **Contraseñas** | bcrypt con salt rounds = 12 |
| **Rate Limiting** | Por IP y por usuario vía Kong + Redis |
| **SQL Injection** | TypeORM con prepared statements; nunca interpolación manual |
| **XSS** | Sanitización con `class-validator` + `sanitize-html` |
| **CORS** | Whitelist explícita de orígenes en Kong |
| **Secrets** | Variables de entorno; nunca hardcodeados; rotación periódica |
| **HTTPS** | TLS 1.3 obligatorio; HSTS headers |
| **PCI Compliance** | Datos de tarjeta solo pasan por Stripe (nunca tocan el servidor) |
| **Audit Trail** | Kafka events + MongoDB para toda acción sensible |
| **Dependency scanning** | `npm audit` + Dependabot en CI |

### Helmet + validación global en NestJS

```typescript
// main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());
  app.use(compression());
  app.enableCors({ origin: process.env.ALLOWED_ORIGINS?.split(',') });

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,          // Elimina propiedades no definidas en el DTO
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }));

  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor(), new TransformInterceptor());

  await app.listen(process.env.PORT ?? 3000);
}
```

---

## 14. Observabilidad

### Stack de Observabilidad

```
Logs:       Winston (JSON estructurado) → Loki → Grafana
Métricas:   Prometheus → Grafana
Trazas:     OpenTelemetry → Jaeger / Tempo
Alertas:    Grafana Alerting → PagerDuty / Slack
```

### Logging estructurado

```typescript
// common/interceptors/logging.interceptor.ts
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, url, body, user } = req;
    const requestId = req.headers['x-request-id'];
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: (data) => {
          const duration = Date.now() - start;
          this.logger.log({
            requestId, method, url,
            statusCode: context.switchToHttp().getResponse().statusCode,
            userId: user?.id,
            duration,
          });
        },
        error: (error) => {
          this.logger.error({
            requestId, method, url,
            userId: user?.id,
            error: error.message,
            stack: error.stack,
            duration: Date.now() - start,
          });
        },
      }),
    );
  }
}
```

### Health Checks

```typescript
// health.controller.ts
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
    private readonly redis: MicroserviceHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
      () => this.redis.pingCheck('redis'),
    ]);
  }

  @Get('ready')
  ready() {
    return { status: 'ready', timestamp: new Date().toISOString() };
  }
}
```

---

## 15. Testing

### Estrategia

| Tipo | Herramienta | Cobertura objetivo |
|---|---|---|
| Unit Tests | Jest + @nestjs/testing | ≥ 85% en Services y UseCases |
| Integration Tests | Jest + Supertest + TestContainers | ≥ 70% en Controllers |
| Contract Tests | Pact.io | Todos los contratos entre servicios |
| E2E Tests | Jest + Supertest | Flujos críticos de negocio |
| Load Tests | k6 | Endpoints de alto tráfico |

### Unit Test — Service

```typescript
// food.service.spec.ts
describe('FoodService', () => {
  let service: FoodService;
  let restaurantRepo: MockType<Repository<Restaurant>>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        FoodService,
        { provide: getRepositoryToken(Restaurant), useFactory: repositoryMockFactory },
        { provide: KafkaProducer, useValue: { emit: jest.fn() } },
      ],
    }).compile();

    service = module.get(FoodService);
    restaurantRepo = module.get(getRepositoryToken(Restaurant));
  });

  describe('createOrder', () => {
    it('should throw NotFoundException when restaurant is inactive', async () => {
      restaurantRepo.findOne.mockResolvedValue(null);
      await expect(service.createOrder('user-id', mockCreateOrderDto))
        .rejects.toThrow(NotFoundException);
    });

    it('should emit kafka event after successful order creation', async () => {
      restaurantRepo.findOne.mockResolvedValue(mockRestaurant);
      const kafkaProducer = module.get(KafkaProducer);

      await service.createOrder('user-id', mockCreateOrderDto);

      expect(kafkaProducer.emit).toHaveBeenCalledWith(
        'food.order.created',
        expect.objectContaining({ restaurantId: mockRestaurant.id }),
      );
    });
  });
});
```

### Load Test con k6

```javascript
// tests/load/order-creation.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 50 },   // Rampa hasta 50 usuarios
    { duration: '3m', target: 50 },   // Mantener 50 usuarios
    { duration: '1m', target: 200 },  // Pico de carga
    { duration: '2m', target: 200 },
    { duration: '1m', target: 0 },    // Bajar
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],  // 95% de requests < 500ms
    http_req_failed: ['rate<0.01'],    // < 1% de errores
  },
};

export default function () {
  const res = http.post(`${__ENV.BASE_URL}/api/v1/food/orders`, JSON.stringify(orderPayload), {
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
  });

  check(res, {
    'status is 201': (r) => r.status === 201,
    'has orderId': (r) => r.json('id') !== undefined,
  });

  sleep(1);
}
```

---

## 16. Roadmap de Implementación

### Sprint 0 — Infraestructura Base (Semana 1)
- [ ] Setup monorepo con NX
- [ ] Docker Compose con todos los servicios de infraestructura
- [ ] Configurar `libs/common` con filtros, interceptors, pipes globales
- [ ] Configurar `libs/database` con TypeORM y migraciones base
- [ ] Configurar `libs/kafka` con producer/consumer base
- [ ] Setup CI/CD pipeline base (lint, test, build)
- [ ] Configurar Kong con rutas placeholder
- [ ] Variables de entorno y gestión de secrets (AWS Secrets Manager)

### Sprint 1 — Auth Service (Semana 2)
- [ ] Entidades: User, RefreshToken, Address
- [ ] Migraciones iniciales
- [ ] Auth: registro, login, refresh, logout
- [ ] OAuth: Google + Apple
- [ ] OTP via Twilio
- [ ] JWT strategy + RolesGuard
- [ ] Tests unitarios e integración del auth service
- [ ] Documentación Swagger

### Sprint 2 — Food Service Core (Semanas 3–4)
- [ ] Entidades: Restaurant, Product, Category, Order, OrderItem
- [ ] Migraciones
- [ ] CRUD de restaurantes (partner)
- [ ] Búsqueda geoespacial con PostGIS
- [ ] Gestión de menú (categorías + productos)
- [ ] Creación y gestión de órdenes
- [ ] Publicación de eventos a Kafka
- [ ] Indexación en Elasticsearch para búsqueda full-text
- [ ] Tests

### Sprint 3 — Payment Service (Semana 5)
- [ ] Entidades: Payment, WalletTransaction
- [ ] Integración Stripe (PaymentIntents + Webhooks)
- [ ] Integración PayPal
- [ ] Wallet interno (saldo, recarga, débito)
- [ ] Consumidor Kafka: confirmar órdenes tras pago exitoso
- [ ] Reembolsos automáticos en cancelaciones
- [ ] Tests

### Sprint 4 — Tracking Service + Real-time (Semana 6)
- [ ] MongoDB setup + índices geoespaciales
- [ ] Socket.IO Gateway con Redis adapter
- [ ] Recepción de ubicaciones de drivers
- [ ] Broadcast a clientes por room de orden
- [ ] Cálculo de ETA con Google Maps Distance Matrix
- [ ] Tests de carga con k6

### Sprint 5 — Notification Service (Semana 7)
- [ ] Integración FCM para push notifications
- [ ] Templates de email con SendGrid
- [ ] SMS via Twilio
- [ ] Consumidores Kafka para todos los eventos de negocio
- [ ] Gestión de preferencias de notificación
- [ ] Tests

### Sprint 6 — Logistics Service (Semana 8)
- [ ] Entidades: Shipment, ShipmentEvent
- [ ] Motor de cotización
- [ ] Asignación de drivers
- [ ] Flujo completo de estados
- [ ] Integración con Tracking Service
- [ ] Tests

### Sprint 7 — Hotel Service (Semana 9)
- [ ] Entidades: Hotel, RoomType, HotelBooking
- [ ] Sistema de disponibilidad con bloqueo de concurrencia
- [ ] Tarifas dinámicas
- [ ] Flujo de reserva completo
- [ ] Tests

### Sprint 8 — Travel Service (Semana 10)
- [ ] Entidades: TravelPackage, FlightBooking, Experience
- [ ] Integración con Amadeus API
- [ ] Catálogo de paquetes y experiencias
- [ ] Flujo de reserva de viajes
- [ ] Tests

### Sprint 9 — Observabilidad y Hardening (Semana 11)
- [ ] Setup Prometheus + Grafana + Loki + Jaeger
- [ ] Health checks en todos los servicios
- [ ] Dashboards de métricas de negocio y técnicas
- [ ] Alertas críticas configuradas
- [ ] Auditoría de seguridad (OWASP Top 10)
- [ ] Pruebas de carga con k6 en todos los endpoints críticos
- [ ] Documentación Swagger completa de todos los servicios

### Sprint 10 — Go Live (Semana 12)
- [ ] Provisionar infraestructura productiva con Terraform (AWS EKS)
- [ ] Deploy de todos los servicios en Kubernetes
- [ ] Configurar autoscaling (HPA) por servicio
- [ ] Runbooks de operaciones
- [ ] Smoke tests en producción
- [ ] Monitoreo 24/7 activo

---

## 📎 Convenciones y Estándares

### Respuestas de API

```typescript
// Éxito
{
  "data": { ... },
  "meta": { "page": 1, "limit": 20, "total": 150 }  // solo en listas
}

// Error
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "El email ya está registrado",
  "code": "EMAIL_ALREADY_EXISTS",  // código de error para el cliente
  "timestamp": "2025-03-04T10:00:00Z",
  "path": "/api/v1/auth/register"
}
```

### Versionado de API

```
/api/v1/...    Versión actual
/api/v2/...    Próxima versión (cuando haya breaking changes)
```

### Reglas de commit (Conventional Commits)

```
feat(food): add geospatial restaurant search
fix(auth): prevent refresh token reuse after rotation
chore(deps): upgrade NestJS to 11.x
docs(api): update swagger for payment endpoints
test(logistics): add quote calculation unit tests
```

---

*Plan generado para **Manager** — Super-app O2O · NestJS 11 + PostgreSQL + Kafka · 2025*

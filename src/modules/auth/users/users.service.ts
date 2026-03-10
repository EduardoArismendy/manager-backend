import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { User, UserRole, UserStatus } from '../entities/user.entity';
import { RefreshToken } from '../entities/refresh-token.entity';
import { Address } from '../entities/address.entity';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
    @InjectRepository(Address)
    private readonly addressRepo: Repository<Address>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email: email.toLowerCase() } });
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  async findByOAuth(provider: string, oauthId: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { oauthProvider: provider, oauthId },
    });
  }

  async create(data: Partial<User>): Promise<User> {
    const user = this.userRepo.create({
      ...data,
      email: data.email?.toLowerCase(),
    });
    return this.userRepo.save(user);
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    await this.userRepo.update(id, data);
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('User no encontrado');
    return user;
  }

  async saveRefreshToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    deviceId?: string,
    ipAddress?: string,
  ): Promise<RefreshToken> {
    const token = this.refreshTokenRepo.create({
      userId,
      tokenHash,
      expiresAt,
      deviceId,
      ipAddress,
    });
    return this.refreshTokenRepo.save(token);
  }

  async getActiveRefreshToken(userId: string): Promise<RefreshToken | null> {
    return this.refreshTokenRepo.findOne({
      where: { userId, revokedAt: IsNull() },
      order: { createdAt: 'DESC' },
    });
  }

  async revokeRefreshToken(tokenId: string): Promise<void> {
    await this.refreshTokenRepo.update(tokenId, { revokedAt: new Date() });
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    await this.refreshTokenRepo.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async getAddresses(userId: string): Promise<Address[]> {
    return this.addressRepo.find({ where: { userId }, order: { isDefault: 'DESC', createdAt: 'ASC' } });
  }

  async createAddress(userId: string, data: Partial<Address>): Promise<Address> {
    if (data.isDefault) {
      await this.addressRepo.update({ userId }, { isDefault: false });
    }
    const address = this.addressRepo.create({ ...data, userId });
    return this.addressRepo.save(address);
  }
}

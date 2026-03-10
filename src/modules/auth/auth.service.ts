import { Injectable, UnauthorizedException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { UsersService } from './users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { User, UserStatus } from './entities/user.entity';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly BCRYPT_ROUNDS = 12;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto, ipAddress?: string): Promise<TokenPair> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException({
        message: 'El email ya está registrado',
        code: 'EMAIL_ALREADY_EXISTS',
      });
    }

    const passwordHash = await bcrypt.hash(dto.password, this.BCRYPT_ROUNDS);
    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone,
    });

    this.logger.log(`User registered: ${user.id}`);
    return this.generateTokenPair(user, undefined, ipAddress);
  }

  async login(dto: LoginDto, ipAddress?: string): Promise<TokenPair> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException({
        message: 'Credenciales inválidas',
        code: 'INVALID_CREDENTIALS',
      });
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException({
        message: 'Cuenta suspendida o eliminada',
        code: 'ACCOUNT_INACTIVE',
      });
    }

    this.logger.log(`User logged in: ${user.id}`);
    return this.generateTokenPair(user, undefined, ipAddress);
  }

  async loginWithOAuth(
    provider: string,
    oauthId: string,
    profile: { email: string; firstName: string; lastName: string; avatarUrl?: string },
    ipAddress?: string,
  ): Promise<TokenPair> {
    let user = await this.usersService.findByOAuth(provider, oauthId);

    if (!user) {
      // Try to find by email
      user = await this.usersService.findByEmail(profile.email);
      if (user) {
        // Link the OAuth account
        user = await this.usersService.update(user.id, {
          oauthProvider: provider,
          oauthId,
          emailVerified: true,
        });
      } else {
        // Create new user
        user = await this.usersService.create({
          email: profile.email,
          firstName: profile.firstName,
          lastName: profile.lastName,
          avatarUrl: profile.avatarUrl,
          oauthProvider: provider,
          oauthId,
          emailVerified: true,
        });
      }
    }

    return this.generateTokenPair(user, undefined, ipAddress);
  }

  async generateTokenPair(
    user: User,
    deviceId?: string,
    ipAddress?: string,
  ): Promise<TokenPair> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const jwtSecret = this.configService.get<string>('jwt.secret');
    const jwtRefreshSecret = this.configService.get<string>('jwt.refreshSecret');
    const expiresIn = this.configService.get<string>('jwt.expiresIn') || '15m';
    const refreshExpiresIn = this.configService.get<string>('jwt.refreshExpiresIn') || '30d';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, { secret: jwtSecret || 'secret', expiresIn: expiresIn as any }),
      this.jwtService.signAsync({ sub: user.id }, { secret: jwtRefreshSecret || 'refresh', expiresIn: refreshExpiresIn as any }),
    ]);

    const tokenHash = await bcrypt.hash(refreshToken, 10);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    await this.usersService.saveRefreshToken(user.id, tokenHash, expiresAt, deviceId, ipAddress);

    return { accessToken, refreshToken, expiresIn: 900 }; // 15min in seconds
  }

  async refreshTokens(refreshToken: string): Promise<TokenPair> {
    try {
      const jwtRefreshSecret = this.configService.get<string>('jwt.refreshSecret');
      const decoded = await this.jwtService.verifyAsync<{ sub: string }>(
        refreshToken,
        { secret: jwtRefreshSecret },
      );

      const user = await this.usersService.findById(decoded.sub);
      if (!user) throw new UnauthorizedException('Token inválido');

      const stored = await this.usersService.getActiveRefreshToken(user.id);
      if (!stored || !(await bcrypt.compare(refreshToken, stored.tokenHash))) {
        // Possible token reuse — revoke all tokens (security measure)
        await this.usersService.revokeAllUserTokens(user.id);
        throw new UnauthorizedException({
          message: 'Token inválido o revocado',
          code: 'TOKEN_REUSE_DETECTED',
        });
      }

      await this.usersService.revokeRefreshToken(stored.id);
      return this.generateTokenPair(user);
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException({
        message: 'Token inválido o expirado',
        code: 'INVALID_TOKEN',
      });
    }
  }

  async logout(userId: string): Promise<void> {
    await this.usersService.revokeAllUserTokens(userId);
    this.logger.log(`User logged out: ${userId}`);
  }

  async sendOtp(phone: string): Promise<{ message: string }> {
    // TODO: Implement Twilio OTP
    // const otp = Math.floor(100000 + Math.random() * 900000).toString();
    // await this.twilioService.sendSms(phone, `Tu código de verificación Manager es: ${otp}`);
    // await this.redisService.set(`otp:${phone}`, otp, 300); // 5 min TTL
    this.logger.log(`OTP requested for phone: ${phone}`);
    return { message: 'OTP enviado exitosamente' };
  }

  async verifyOtp(phone: string, code: string): Promise<{ verified: boolean }> {
    // TODO: Implement OTP verification with Redis
    // const stored = await this.redisService.get(`otp:${phone}`);
    // if (!stored || stored !== code) throw new BadRequestException('OTP inválido o expirado');
    // await this.usersService.update(userId, { phone, phoneVerified: true });
    this.logger.log(`OTP verified for phone: ${phone}`);
    return { verified: true };
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(email);
    if (user) {
      // TODO: Generate reset token, store in Redis, send email via SendGrid
      this.logger.log(`Password reset requested for: ${email}`);
    }
    // Always return success to prevent email enumeration
    return { message: 'Si el email existe, recibirás instrucciones para restablecer tu contraseña' };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    // TODO: Validate token from Redis, update password
    const passwordHash = await bcrypt.hash(newPassword, this.BCRYPT_ROUNDS);
    this.logger.log('Password reset executed');
    return { message: 'Contraseña actualizada exitosamente' };
  }
}

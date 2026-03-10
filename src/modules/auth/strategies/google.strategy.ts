import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback, Profile } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  private readonly logger = new Logger(GoogleStrategy.name);

  constructor(private readonly configService: ConfigService) {
    super({
      clientID: configService.get<string>('app.google.clientId') || 'GOOGLE_CLIENT_ID',
      clientSecret: configService.get<string>('app.google.clientSecret') || 'GOOGLE_CLIENT_SECRET',
      callbackURL: configService.get<string>('app.google.callbackUrl'),
      scope: ['email', 'profile'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<void> {
    const { id, emails, photos, name } = profile;
    const user = {
      oauthId: id,
      email: emails?.[0]?.value,
      firstName: name?.givenName || '',
      lastName: name?.familyName || '',
      avatarUrl: photos?.[0]?.value,
      provider: 'google',
    };
    this.logger.log(`Google OAuth: ${user.email}`);
    done(null, user);
  }
}

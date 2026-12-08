import {AccountRecoveryService} from './account-recovery.service';
import {AccountRecoveryController} from './account-recovery.controller';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { StoreAccessGuard } from '../../common/guards/store-access.guard';
import { AuthSeedService } from '../../database/seeds/auth-seed.service';
@Module({
  imports: [ConfigModule, JwtModule.registerAsync({
    imports: [ConfigModule], inject: [ConfigService],
    useFactory: (config: ConfigService) => {
      const secret = config.getOrThrow<string>('JWT_SECRET');
      if (secret.length < 32 || secret === 'replace_with_a_long_random_secret') throw new Error('Set JWT_SECRET to a fresh random secret of at least 32 characters');
      return { secret, signOptions: { algorithm: 'HS256', expiresIn: 3600, issuer: 'commerceiq', audience: 'commerceiq-web' } };
    },
  }), ThrottlerModule.forRoot([{ ttl: 60000, limit: 10 }])],
  controllers: [AuthController,AccountRecoveryController],
  providers: [AccountRecoveryService,AuthService, JwtAuthGuard, RolesGuard, StoreAccessGuard, AuthSeedService],
  exports: [AuthService, JwtModule, JwtAuthGuard, RolesGuard, StoreAccessGuard],
})
export class AuthModule {}

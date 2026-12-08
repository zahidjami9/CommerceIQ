import { VerificationCodes1764115204000 } from './migrations/1764115204000-VerificationCodes';
import { FinalEnhancements1764115203000 } from './migrations/1764115203000-FinalEnhancements';
import { Marketplace1764115202000 } from './migrations/1764115202000-Marketplace';
import { StoreApproval1764115201000 } from './migrations/1764115201000-StoreApproval';
import { SaasTenancy1764115200000 } from './migrations/1764115200000-SaasTenancy';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DATABASE_ENTITIES } from './entities';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.getOrThrow<string>('DB_HOST'),
        port: Number(config.get('DB_PORT') || 5432),
        username: config.getOrThrow<string>('DB_USERNAME'),
        password: config.getOrThrow<string>('DB_PASSWORD'),
        database: config.getOrThrow<string>('DB_NAME'),
        entities: DATABASE_ENTITIES,
        autoLoadEntities: true,
        // Apply additive schema changes through versioned migrations only.
        synchronize: false,
        migrations: [SaasTenancy1764115200000, StoreApproval1764115201000, Marketplace1764115202000, FinalEnhancements1764115203000, VerificationCodes1764115204000],
        migrationsRun: true,
        migrationsTransactionMode: 'all',
        logging: ['error', 'schema'],
      }),
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}

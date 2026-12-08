import {EnhancementsModule} from './modules/enhancements/enhancements.module';
import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health.controller';
import { AuthModule } from './modules/auth/auth.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { ToolsModule } from './modules/tools/tools.module';
import { ForecastModule } from './modules/forecast/forecast.module';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';
import { ProcurementModule } from './modules/procurement/procurement.module';
import { SalesModule } from './modules/sales/sales.module';
import { ManagementModule } from './modules/management/management.module';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware';
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule, AuthModule, DashboardModule, ManagementModule, CatalogModule, SalesModule, ProcurementModule, MarketplaceModule, ForecastModule, ToolsModule, EnhancementsModule],
  controllers: [HealthController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes({ path: '{*path}', method: RequestMethod.ALL });
  }
}

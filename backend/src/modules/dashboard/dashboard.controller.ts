import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../auth/auth.types';
import { DashboardService, type Overview } from './dashboard.service';
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}
  @Get('overview')
  overview(@CurrentUser() user: AuthUser, @Query('storeId') storeId?: string): Promise<Overview> {
    return this.dashboard.overview(user, storeId);
  }
}

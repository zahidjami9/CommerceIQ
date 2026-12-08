import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
@Controller('health')
export class HealthController {
  constructor(private readonly db: DataSource) {}
  @Get() check() { return {status:'ok',service:'CommerceIQ API'}; }
  @Get('database') async database() {
    try { await this.db.query('SELECT 1'); return {status:'ok',database:'connected'}; }
    catch { throw new ServiceUnavailableException('Database unavailable'); }
  }
}

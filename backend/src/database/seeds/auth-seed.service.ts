import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { isEmail } from 'class-validator';
import * as bcrypt from 'bcryptjs';
import { RoleName } from '../../common/enums/role.enum';
import { Role } from '../entities/role.entity';
import { User } from '../entities/user.entity';
import { AuditLog } from '../entities/audit-log.entity';
@Injectable()
export class AuthSeedService implements OnModuleInit {
  private readonly logger = new Logger(AuthSeedService.name);
  constructor(private readonly db: DataSource, private readonly config: ConfigService) {}
  async onModuleInit() {
    await this.db.getRepository(Role).createQueryBuilder().insert().values(Object.values(RoleName).map(name => ({ name }))).orIgnore().execute();
    const email = this.config.get<string>('BOOTSTRAP_ADMIN_EMAIL')?.trim().toLowerCase();
    const password = this.config.get<string>('BOOTSTRAP_ADMIN_PASSWORD');
    if (!email && !password) return;
    if (!email || !password || !isEmail(email) || email.length > 254 || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) throw new Error('Bootstrap admin requires a valid email and a 12–72 byte password');
    const role = await this.db.getRepository(Role).findOneByOrFail({ name: RoleName.SUPER_ADMIN });
    const hash = await bcrypt.hash(password, 12);
    await this.db.transaction(async manager => {
      const repo = manager.getRepository(User);
      // Serialize the one-time bootstrap across concurrent local instances.
      await manager.query('SELECT pg_advisory_xact_lock(732601)');
      const existing = await repo.findOneBy({ email });
      if (existing) {
        if (existing.roleId !== role.id) throw new Error('Bootstrap email already belongs to a non-admin account');
        this.logger.log('Bootstrap administrator already exists; unchanged');
        return;
      }
      if (await repo.existsBy({ roleId: role.id })) throw new Error('A Super Admin already exists; bootstrap is disabled');
      const admin = await repo.save(repo.create({ fullName: 'CommerceIQ Administrator', email, passwordHash: hash, roleId: role.id, isActive: true }));
      await manager.getRepository(AuditLog).insert({ userId: admin.id, action: 'ADMIN_BOOTSTRAPPED', entityType: 'User', entityId: admin.id });
      this.logger.log('Initial Super Admin created');
    });
  }
}

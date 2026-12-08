import { BadRequestException, CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { DataSource } from 'typeorm';
import { Store } from '../../database/entities/store.entity';
import { StoreMember } from '../../database/entities/store-member.entity';
import { RoleName } from '../enums/role.enum';
import type { AuthRequest } from '../../modules/auth/auth.types';
// Apply after JwtAuthGuard on routes containing :storeId. Business services must also scope queries by storeId.
@Injectable()
export class StoreAccessGuard implements CanActivate {
  constructor(private readonly db: DataSource) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    if (!req.user) throw new UnauthorizedException();
    const storeId = req.params?.storeId;
    if (!storeId || !isUUID(storeId)) throw new BadRequestException('Valid storeId required');
    const store = await this.db.getRepository(Store).findOneBy({ id: storeId, isActive: true, approvalStatus: 'APPROVED' });
    if (!store) throw new ForbiddenException('Store unavailable');
    if (req.user.role === RoleName.SUPPLIER) throw new ForbiddenException('Supplier accounts cannot operate buyer stores');
    if (req.user.role === RoleName.SUPER_ADMIN) return true;
    if (!req.user.organizationId || store.organizationId !== req.user.organizationId) throw new ForbiddenException("Store unavailable");
    if (req.user.role === RoleName.BUSINESS_OWNER) return true;
    const member = await this.db.getRepository(StoreMember).findOne({ where: { storeId, userId: req.user.id, isActive: true }, relations: { role: true } });
    if (!member || member.role.name !== req.user.role) throw new ForbiddenException('No authorized store assignment');
    return true;
  }
}

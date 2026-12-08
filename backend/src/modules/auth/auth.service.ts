import {AccountRecoveryService} from './account-recovery.service';
import { createHash } from 'crypto';
import { Organization } from '../../database/entities/organization.entity';
import { TeamInvitation } from '../../database/entities/team-invitation.entity';
import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource, EntityManager, QueryFailedError } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../../database/entities/user.entity';
import { Role } from '../../database/entities/role.entity';
import { AuditLog } from '../../database/entities/audit-log.entity';
import { RoleName } from '../../common/enums/role.enum';
import { notifyBusinessRegistered } from '../../common/approval-notifications';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import type { AuthUser, AuthResult } from './auth.types';

@Injectable()
export class AuthService {
  constructor(private readonly db: DataSource, private readonly jwt: JwtService, private readonly recovery: AccountRecoveryService) {}

  private safeUser(user: User): AuthUser {
    return { id: user.id, fullName: user.fullName, email: user.email, role: user.role.name as RoleName, organizationId: user.organizationId };
  }
  private async audit(manager: EntityManager, userId: string, action: string) {
    await manager.getRepository(AuditLog).insert({ userId, action, entityType: 'User', entityId: userId });
  }
  async register(dto: RegisterDto): Promise<AuthUser & {verificationRequired:true;emailSent:boolean}> {
    this.recovery.assertEmailConfigured();
    if (Buffer.byteLength(dto.password, 'utf8') > 72) throw new BadRequestException('Password must be at most 72 UTF-8 bytes');
    if (Boolean(dto.businessName) === Boolean(dto.inviteCode)) throw new BadRequestException("Provide a business name or an invitation code, not both");
    if (dto.accountType === 'supplier' && dto.inviteCode) throw new BadRequestException('Supplier registration cannot use team invitations');
    const hash = await bcrypt.hash(dto.password, 12);
    try {
      const registered = await this.db.transaction(async manager => {
        const users = manager.getRepository(User);
        let organizationId: string;
        let roleName: RoleName = RoleName.BUSINESS_OWNER;
        if (dto.inviteCode) {
          const invitation = await manager.getRepository(TeamInvitation).findOne({where:{tokenHash:createHash('sha256').update(dto.inviteCode).digest('hex')},lock:{mode:'pessimistic_write'}});
          if (!invitation || invitation.usedAt || invitation.expiresAt.getTime() <= Date.now() || invitation.email !== dto.email || ![RoleName.STORE_MANAGER,RoleName.INVENTORY_STAFF].includes(invitation.role as RoleName)) throw new BadRequestException('Invalid, expired or already-used invitation');
          organizationId=invitation.organizationId;
          roleName=invitation.role as RoleName;
          await manager.getRepository(TeamInvitation).update(invitation.id,{usedAt:new Date()});
        } else {
          const organization=await manager.getRepository(Organization).save({name:dto.businessName!});
          organizationId=organization.id;
          if (dto.accountType === 'supplier') roleName = RoleName.SUPPLIER;
        }
        const role = await manager.getRepository(Role).findOneByOrFail({ name: roleName });
        const user = await users.save(users.create({ fullName: dto.fullName, email: dto.email, passwordHash: hash, roleId: role.id, organizationId, isActive: true, emailVerificationRequired: true }));
        if (roleName === RoleName.SUPPLIER) await manager.query('INSERT INTO marketplace_suppliers (user_id, company_name) VALUES ($1,$2)', [user.id,dto.businessName]);
        await this.audit(manager, user.id, 'USER_REGISTERED');
        if (roleName === RoleName.BUSINESS_OWNER) await notifyBusinessRegistered(manager, dto.businessName!, user.fullName);
        return this.safeUser(Object.assign(user, { role }));
      });
      let emailSent=false; try{emailSent=await this.recovery.sendVerification(registered.email);}catch{/* Account exists; verification can be retried. */}
      return {...registered,verificationRequired:true,emailSent};
    } catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505') throw new ConflictException('Email is already registered');
      throw error;
    }
  }
  async login(dto: LoginDto): Promise<AuthResult> {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) throw new UnauthorizedException('Invalid email or password');
    const user = await this.db.getRepository(User).createQueryBuilder('user')
      .addSelect('user.passwordHash').innerJoinAndSelect('user.role', 'role')
      .where('user.email = :email', { email: dto.email }).getOne();
    // Use a valid dummy bcrypt hash when no user exists to reduce timing differences.
    const hash = user?.passwordHash ?? '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxopUnPlv.X6yAwMFsb6pdNX5UK';
    const valid = await bcrypt.compare(dto.password, hash);
    if (!user || !valid || !user.isActive) throw new UnauthorizedException('Invalid email or password');
    if (user.emailVerificationRequired && !user.emailVerifiedAt) throw new UnauthorizedException({message:'Verify your email before signing in.',code:'EMAIL_VERIFICATION_REQUIRED'});
    const accessToken = await this.jwt.signAsync({ sub: user.id, ver: user.tokenVersion });
    await this.audit(this.db.manager, user.id, 'USER_LOGIN');
    return { accessToken, user: this.safeUser(user) };
  }
  async getActiveUser(id: string, version = 0): Promise<AuthUser> {
    const user = await this.db.getRepository(User).findOne({ where: { id, isActive: true }, relations: { role: true } });
    if (!user || user.tokenVersion !== version || (user.emailVerificationRequired && !user.emailVerifiedAt)) throw new UnauthorizedException('Account unavailable or session expired');
    return this.safeUser(user);
  }
}

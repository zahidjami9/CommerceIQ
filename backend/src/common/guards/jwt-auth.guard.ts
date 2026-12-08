import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { isUUID } from 'class-validator';
import { AuthService } from '../../modules/auth/auth.service';
import type { AuthRequest } from '../../modules/auth/auth.types';
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    const match = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization ?? '');
    if (!match) throw new UnauthorizedException('Bearer token required');
    let payload: { sub?: string; ver?: number };
    try {
      payload = await this.jwt.verifyAsync(match[1], { algorithms: ['HS256'], issuer: 'commerceiq', audience: 'commerceiq-web' });
    } catch { throw new UnauthorizedException('Invalid or expired token'); }
    if (typeof payload.sub !== 'string' || !isUUID(payload.sub)) throw new UnauthorizedException('Invalid token subject');
    req.user = await this.auth.getActiveUser(payload.sub, payload.ver ?? 0);
    return true;
  }
}

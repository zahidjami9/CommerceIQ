import type { RoleName } from '../../common/enums/role.enum';
export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: RoleName;
  organizationId: string | null;
}
export interface AuthResult { accessToken: string; user: AuthUser; }
export interface AuthRequest { headers: { authorization?: string }; user?: AuthUser; params?: Record<string, string>; }

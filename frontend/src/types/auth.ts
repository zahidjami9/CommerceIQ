export type RoleName = 'SUPER_ADMIN' | 'BUSINESS_OWNER' | 'STORE_MANAGER' | 'INVENTORY_STAFF' | 'SUPPLIER';
export interface AuthUser { id: string; fullName: string; email: string; role: RoleName; organizationId: string | null; }
export interface AuthResult { accessToken: string; user: AuthUser; }
export interface LoginInput { email: string; password: string; }
export interface RegisterInput extends LoginInput { fullName: string; accountType?: 'owner' | 'supplier'; businessName?: string; inviteCode?: string; }

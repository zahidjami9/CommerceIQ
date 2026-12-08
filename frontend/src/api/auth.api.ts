import { api } from './client';
import type { AuthResult, AuthUser, LoginInput, RegisterInput } from '../types/auth';
export const authApi = {
  login: async (input: LoginInput) => (await api.post<AuthResult>('/auth/login', input)).data,
  register: async (input: RegisterInput) => (await api.post<AuthUser & {verificationRequired:true;emailSent:boolean}>('/auth/register', input, {timeout:45000})).data,
  me: async (token: string) => (await api.get<AuthUser>('/auth/me', { headers: { Authorization: `Bearer ${token}` } })).data,
  adminCheck: async (token: string) => (await api.get<{status: string; message: string}>('/auth/admin-check', { headers: { Authorization: `Bearer ${token}` } })).data,
};

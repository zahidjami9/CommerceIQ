import { api } from './client';
import type { Overview } from '../types/dashboard';
export async function getOverview(token: string, storeId: string, signal?: AbortSignal) {
  return (await api.get<Overview>('/dashboard/overview', { headers: { Authorization: `Bearer ${token}` }, params: storeId ? {storeId} : {}, signal })).data;
}

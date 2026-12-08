import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { DataSource } from 'typeorm';
import { RoleName } from '../../common/enums/role.enum';
import type { AuthUser } from '../auth/auth.types';
export interface StoreSummary { id: string; name: string; currency: string; }
export interface DashboardMetrics { products: number; lowStock: number; units: number; outOfStock: number; healthy: number; low: number; untracked: number; orders: number | null; customers: number | null; revenue: string | null; }
export interface Overview { stores: StoreSummary[]; selectedStore: StoreSummary | null; commercial: boolean; metrics: DashboardMetrics | null; sales: {day: string; amount: number}[]; lowStock: {id: string; name: string; sku: string; quantity: number; reorderLevel: number}[]; }
@Injectable()
export class DashboardService {
  constructor(private readonly db: DataSource) {}
  async overview(user: AuthUser, requestedStore?: string): Promise<Overview> {
    if (user.role === RoleName.SUPPLIER) throw new ForbiddenException('Use the supplier marketplace workspace');
    if (requestedStore !== undefined && (typeof requestedStore !== 'string' || !isUUID(requestedStore))) throw new BadRequestException('Invalid storeId');
    return this.db.transaction('REPEATABLE READ', async (manager) => {
      const admin = user.role === RoleName.SUPER_ADMIN;
      const commercial = admin || user.role === RoleName.STORE_MANAGER || user.role === RoleName.BUSINESS_OWNER;
      const stores: StoreSummary[] = await manager.query(`SELECT s.id, s.name, s.currency FROM stores s WHERE s.is_active = true AND s.approval_status = 'APPROVED' AND ($1::boolean OR (s.organization_id = $4::uuid AND ($3 = 'BUSINESS_OWNER' OR EXISTS (SELECT 1 FROM store_members sm JOIN roles r ON r.id = sm.role_id WHERE sm.store_id = s.id AND sm.user_id = $2 AND sm.is_active = true AND r.name = $3)))) ORDER BY s.name, s.id`, [admin, user.id, user.role, user.organizationId]);
      const selected = requestedStore ? stores.find(s => s.id === requestedStore) : stores[0];
      if (requestedStore && !selected) throw new ForbiddenException('No authorized store assignment');
      const base = { stores, selectedStore: selected ?? null, commercial };
      if (!selected) return { ...base, metrics: null, sales: [], lowStock: [] };
      const [stock] = await manager.query(`SELECT count(*)::int AS products, count(i.id) FILTER (WHERE i.quantity <= i.reorder_level)::int AS "lowStock", coalesce(sum(i.quantity),0)::int AS units, count(i.id) FILTER (WHERE i.quantity = 0)::int AS "outOfStock", count(i.id) FILTER (WHERE i.quantity > i.reorder_level)::int AS healthy, count(i.id) FILTER (WHERE i.quantity > 0 AND i.quantity <= i.reorder_level)::int AS low, count(*) FILTER (WHERE i.id IS NULL)::int AS untracked FROM products p LEFT JOIN inventory i ON i.product_id = p.id WHERE p.store_id = $1 AND p.is_active`, [selected.id]);
      const lowStock = await manager.query(`SELECT p.id, p.name, p.sku, i.quantity, i.reorder_level AS "reorderLevel" FROM inventory i JOIN products p ON p.id = i.product_id WHERE p.store_id = $1 AND p.is_active AND i.quantity <= i.reorder_level ORDER BY i.quantity, p.name, p.id LIMIT 8`, [selected.id]);
      if (!commercial) return { ...base, metrics: { ...stock, orders: null, customers: null, revenue: null }, sales: [], lowStock };
      const [business] = await manager.query(`SELECT (SELECT count(*)::int FROM orders WHERE store_id = $1) AS orders, (SELECT count(*)::int FROM customers WHERE store_id = $1) AS customers, (SELECT coalesce(sum(total_amount),0)::text FROM orders WHERE store_id = $1 AND status = 'DELIVERED' AND currency = $2) AS revenue`, [selected.id, selected.currency]);
      const sales = await manager.query(`WITH days AS (SELECT ((now() AT TIME ZONE 'UTC')::date - n)::date AS day FROM generate_series(0,6) n), daily AS (SELECT (created_at AT TIME ZONE 'UTC')::date AS day, sum(total_amount) AS amount FROM orders WHERE store_id = $1 AND currency = $2 AND status = 'DELIVERED' AND created_at >= (((now() AT TIME ZONE 'UTC')::date - 6)::timestamp AT TIME ZONE 'UTC') GROUP BY 1) SELECT to_char(days.day,'YYYY-MM-DD') AS day, coalesce(daily.amount,0)::float8 AS amount FROM days LEFT JOIN daily USING(day) ORDER BY days.day`, [selected.id, selected.currency]);
      return { ...base, metrics: { ...stock, ...business }, sales, lowStock };
    });
  }
}

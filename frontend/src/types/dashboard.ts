export interface StoreSummary { id: string; name: string; currency: string; }
export interface DashboardMetrics { products: number; lowStock: number; units: number; outOfStock: number; healthy: number; low: number; untracked: number; orders: number | null; customers: number | null; revenue: string | null; }
export interface Overview { stores: StoreSummary[]; selectedStore: StoreSummary | null; commercial: boolean; metrics: DashboardMetrics | null; sales: {day: string; amount: number}[]; lowStock: {id: string; name: string; sku: string; quantity: number; reorderLevel: number}[]; }

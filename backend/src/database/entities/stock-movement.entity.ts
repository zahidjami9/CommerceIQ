import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, Relation, ManyToOne, Check, Index } from 'typeorm';
import { Inventory } from './inventory.entity';
import { User } from './user.entity';
import { Order } from './order.entity';
import { PurchaseOrder } from './purchase-order.entity';

@Entity('stock_movements')
@Index('ix_movement_inventory_date', ['inventoryId', 'createdAt'])
@Check("ck_movement_type", `type IN ('RECEIPT', 'SALE', 'RETURN', 'ADJUSTMENT')`)
@Check("ck_movement_values", `quantity_change <> 0 AND quantity_after >= 0 AND (type NOT IN ('RECEIPT','RETURN') OR quantity_change > 0) AND (type <> 'SALE' OR quantity_change < 0)`)
@Check("ck_movement_reference", `order_id IS NULL OR purchase_order_id IS NULL`)
export class StockMovement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'inventory_id' })
  inventoryId: string;

  @ManyToOne(() => Inventory, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'inventory_id' })
  inventory: Relation<Inventory>;

  @Column({ type: 'uuid', name: 'performed_by_id', nullable: true })
  performedById: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'performed_by_id' })
  performedBy: Relation<User> | null;

  @Column({ type: 'uuid', name: 'order_id', nullable: true })
  orderId: string | null;

  @ManyToOne(() => Order, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'order_id' })
  order: Relation<Order> | null;

  @Column({ type: 'uuid', name: 'purchase_order_id', nullable: true })
  purchaseOrderId: string | null;

  @ManyToOne(() => PurchaseOrder, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'purchase_order_id' })
  purchaseOrder: Relation<PurchaseOrder> | null;

  @Column({ type: 'varchar', name: 'type', length: 30 })
  type: string;

  @Column({ type: 'integer', name: 'quantity_change' })
  quantityChange: number;

  @Column({ type: 'integer', name: 'quantity_after' })
  quantityAfter: number;

  @Column({ type: 'text', name: 'reason', nullable: true })
  reason: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

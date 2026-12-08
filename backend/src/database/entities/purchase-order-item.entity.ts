import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, Relation, ManyToOne, Check, Unique } from 'typeorm';
import { PurchaseOrder } from './purchase-order.entity';
import { Product } from './product.entity';

@Entity('purchase_order_items')
@Unique('uq_po_item_product', ['purchaseOrderId', 'productId'])
@Check("ck_po_item_values", `quantity > 0 AND received_quantity >= 0 AND received_quantity <= quantity AND unit_cost >= 0`)
export class PurchaseOrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'purchase_order_id' })
  purchaseOrderId: string;

  @ManyToOne(() => PurchaseOrder, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'purchase_order_id' })
  purchaseOrder: Relation<PurchaseOrder>;

  @Column({ type: 'uuid', name: 'product_id' })
  productId: string;

  @ManyToOne(() => Product, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'product_id' })
  product: Relation<Product>;

  @Column({ type: 'integer', name: 'quantity' })
  quantity: number;

  @Column({ type: 'integer', name: 'received_quantity', default: 0 })
  receivedQuantity: number;

  @Column({ type: 'numeric', name: 'unit_cost', precision: 14, scale: 2 })
  unitCost: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

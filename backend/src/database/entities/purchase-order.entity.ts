import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, Relation, ManyToOne, Check, Unique, Index } from 'typeorm';
import { Store } from './store.entity';
import { Supplier } from './supplier.entity';
import { User } from './user.entity';

@Entity('purchase_orders')
@Unique('uq_po_store_number', ['storeId', 'purchaseNumber'])
@Index('ix_po_store_status', ['storeId', 'status'])
@Check("ck_po_total", `total_amount >= 0`)
@Check("ck_po_status", `status IN ('DRAFT', 'APPROVED', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED')`)
export class PurchaseOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'store_id' })
  storeId: string;

  @ManyToOne(() => Store, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'store_id' })
  store: Relation<Store>;

  @Column({ type: 'uuid', name: 'supplier_id' })
  supplierId: string;

  @ManyToOne(() => Supplier, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supplier_id' })
  supplier: Relation<Supplier>;

  @Column({ type: 'uuid', name: 'created_by_id', nullable: true })
  createdById: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: Relation<User> | null;

  @Column({ type: 'varchar', name: 'purchase_number', length: 60 })
  purchaseNumber: string;

  @Column({ type: 'varchar', name: 'status', length: 30, default: 'DRAFT' })
  status: string;

  @Column({ type: 'numeric', name: 'total_amount', precision: 14, scale: 2, default: 0 })
  totalAmount: string;

  @Column({ type: 'varchar', name: 'currency', length: 3, default: 'PKR' })
  currency: string;

  @Column({ type: 'date', name: 'expected_date', nullable: true })
  expectedDate: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

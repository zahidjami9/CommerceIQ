import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, Relation, ManyToOne, Check, Unique, Index } from 'typeorm';
import { Store } from './store.entity';
import { Customer } from './customer.entity';
import { User } from './user.entity';

@Entity('orders')
@Unique('uq_order_store_number', ['storeId', 'orderNumber'])
@Index('ix_order_store_created', ['storeId', 'createdAt'])
@Check("ck_order_total", `total_amount >= 0`)
@Check("ck_order_status", `status IN ('PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED')`)
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'store_id' })
  storeId: string;

  @ManyToOne(() => Store, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'store_id' })
  store: Relation<Store>;

  @Column({ type: 'uuid', name: 'customer_id', nullable: true })
  customerId: string | null;

  @ManyToOne(() => Customer, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'customer_id' })
  customer: Relation<Customer> | null;

  @Column({ type: 'uuid', name: 'created_by_id', nullable: true })
  createdById: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: Relation<User> | null;

  @Column({ type: 'varchar', name: 'order_number', length: 60 })
  orderNumber: string;

  @Column({ type: 'varchar', name: 'status', length: 30, default: 'PENDING' })
  status: string;

  @Column({ type: 'numeric', name: 'total_amount', precision: 14, scale: 2, default: 0 })
  totalAmount: string;

  @Column({ type: 'varchar', name: 'currency', length: 3, default: 'PKR' })
  currency: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

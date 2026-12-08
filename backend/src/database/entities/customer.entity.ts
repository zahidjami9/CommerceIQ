import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, Relation, ManyToOne, Index } from 'typeorm';
import { Store } from './store.entity';

@Entity('customers')
@Index('ix_customer_store_name', ['storeId', 'fullName'])
export class Customer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'store_id' })
  storeId: string;

  @ManyToOne(() => Store, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'store_id' })
  store: Relation<Store>;

  @Column({ type: 'varchar', name: 'full_name', length: 150 })
  fullName: string;

  @Column({ type: 'varchar', name: 'email', length: 254, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', name: 'phone', length: 40, nullable: true })
  phone: string | null;

  @Column({ type: 'text', name: 'address', nullable: true })
  address: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

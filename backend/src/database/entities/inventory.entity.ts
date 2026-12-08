import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, Relation, OneToOne, Check } from 'typeorm';
import { Product } from './product.entity';

@Entity('inventory')
@Check("ck_inventory_nonnegative", `quantity >= 0 AND reorder_level >= 0`)
export class Inventory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'product_id' })
  productId: string;

  @OneToOne(() => Product, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'product_id' })
  product: Relation<Product>;

  @Column({ type: 'integer', name: 'quantity', default: 0 })
  quantity: number;

  @Column({ type: 'integer', name: 'reorder_level', default: 10 })
  reorderLevel: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

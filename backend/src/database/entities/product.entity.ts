import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, Relation, ManyToOne, Check, Unique, Index } from 'typeorm';
import { Store } from './store.entity';
import { Category } from './category.entity';

@Entity('products')
@Unique('uq_product_store_sku', ['storeId', 'sku'])
@Index('ix_product_store_name', ['storeId', 'name'])
@Check("ck_product_prices", `price >= 0 AND cost_price >= 0`)
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'store_id' })
  storeId: string;

  @ManyToOne(() => Store, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'store_id' })
  store: Relation<Store>;

  @Column({ type: 'uuid', name: 'category_id', nullable: true })
  categoryId: string | null;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_id' })
  category: Relation<Category> | null;

  @Column({ type: 'varchar', name: 'name', length: 180 })
  name: string;

  @Column({ type: 'varchar', name: 'sku', length: 80 })
  sku: string;

  @Column({ type: 'text', name: 'description', nullable: true })
  description: string | null;

  @Column({ type: 'numeric', name: 'price', precision: 14, scale: 2 })
  price: string;

  @Column({ type: 'numeric', name: 'cost_price', precision: 14, scale: 2, default: 0 })
  costPrice: string;

  @Column({ type: 'varchar', name: 'image_url', length: 500, nullable: true })
  imageUrl: string | null;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

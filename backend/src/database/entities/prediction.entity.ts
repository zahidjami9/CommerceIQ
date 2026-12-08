import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, Relation, ManyToOne, Check, Unique, Index } from 'typeorm';
import { Product } from './product.entity';

@Entity('predictions')
@Unique('uq_prediction_run_day', ['productId', 'forecastDate', 'generatedAt', 'modelVersion'])
@Index('ix_prediction_product_date', ['productId', 'forecastDate'])
@Check("ck_prediction_values", `predicted_demand >= 0 AND recommended_reorder >= 0`)
export class Prediction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'product_id' })
  productId: string;

  @ManyToOne(() => Product, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'product_id' })
  product: Relation<Product>;

  @Column({ type: 'date', name: 'forecast_date' })
  forecastDate: string;

  @Column({ type: 'timestamptz', name: 'generated_at' })
  generatedAt: Date;

  @Column({ type: 'numeric', name: 'predicted_demand', precision: 12, scale: 2 })
  predictedDemand: string;

  @Column({ type: 'integer', name: 'recommended_reorder', default: 0 })
  recommendedReorder: number;

  @Column({ type: 'varchar', name: 'model_version', length: 80 })
  modelVersion: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

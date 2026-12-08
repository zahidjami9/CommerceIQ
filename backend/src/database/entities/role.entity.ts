import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Check, Unique } from 'typeorm';

@Entity('roles')
@Unique('uq_role_name', ['name'])
@Check("ck_role_name", `name IN ('SUPER_ADMIN', 'BUSINESS_OWNER', 'STORE_MANAGER', 'INVENTORY_STAFF', 'SUPPLIER')`)
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', name: 'name', length: 40 })
  name: string;

  @Column({ type: 'text', name: 'description', nullable: true })
  description: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

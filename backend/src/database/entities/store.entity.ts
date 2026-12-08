import { Organization } from './organization.entity';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Check, Unique, ManyToOne, JoinColumn, Relation } from 'typeorm';

export type StoreApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

@Entity('stores')
@Check('ck_store_approval_status', `approval_status IN ('PENDING','APPROVED','REJECTED')`)
@Check('ck_store_approval_active', `NOT is_active OR approval_status = 'APPROVED'`)
@Unique('uq_store_org_slug', ['organizationId','slug'])
@Check("ck_store_currency", `currency ~ '^[A-Z]{3}$'`)
export class Store {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({type:'uuid',name:'organization_id',nullable:false})
  organizationId: string;

  @ManyToOne(()=>Organization,{nullable:false,onDelete:'RESTRICT'})
  @JoinColumn({name:'organization_id'})
  organization: Relation<Organization>;

  @Column({ type: 'varchar', name: 'name', length: 150 })
  name: string;

  @Column({ type: 'varchar', name: 'slug', length: 100 })
  slug: string;

  @Column({ type: 'varchar', name: 'currency', length: 3, default: 'PKR' })
  currency: string;

  @Column({ type: 'text', name: 'address', nullable: true })
  address: string | null;

  @Column({ type: 'boolean', name: 'is_active', default: false })
  isActive: boolean;

  @Column({name:'approval_status',type:'varchar',length:12,default:'PENDING'})
  approvalStatus: StoreApprovalStatus;

  @Column({name:'business_type',type:'varchar',length:100,nullable:true})
  businessType: string | null;

  @Column({name:'business_description',type:'text',nullable:true})
  businessDescription: string | null;

  @Column({name:'review_reason',type:'text',nullable:true})
  reviewReason: string | null;

  @Column({name:'reviewed_at',type:'timestamptz',nullable:true})
  reviewedAt: Date | null;

  @Column({name:'reviewed_by',type:'uuid',nullable:true})
  reviewedBy: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

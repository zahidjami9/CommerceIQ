import { Organization } from './organization.entity';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, Relation, ManyToOne, Check, Unique } from 'typeorm';
import { Role } from './role.entity';

@Entity('users')
@Unique('uq_user_email', ['email'])
@Check("ck_user_email_lower", `email = lower(email)`)
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({type:'uuid',name:'organization_id',nullable:true})
  organizationId: string | null;

  @ManyToOne(()=>Organization,{nullable:true,onDelete:'RESTRICT'})
  @JoinColumn({name:'organization_id'})
  organization: Relation<Organization> | null;

  @Column({ type: 'varchar', name: 'full_name', length: 150 })
  fullName: string;

  @Column({ type: 'varchar', name: 'email', length: 254 })
  email: string;

  @Column({ type: 'varchar', name: 'password_hash', length: 255, select: false })
  passwordHash: string;

  @Column({ type: 'uuid', name: 'role_id' })
  roleId: string;

  @ManyToOne(() => Role, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'role_id' })
  role: Relation<Role>;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive: boolean;

  @Column({name:'email_verified_at',type:'timestamptz',nullable:true})
  emailVerifiedAt: Date | null;
  @Column({name:'email_verification_required',type:'boolean',default:false})
  emailVerificationRequired: boolean;
  @Column({name:'token_version',type:'integer',default:0})
  tokenVersion: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

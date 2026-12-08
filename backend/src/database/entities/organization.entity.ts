import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';
@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({type:'varchar',length:150}) name: string;
  @CreateDateColumn({name:'created_at',type:'timestamptz'}) createdAt: Date;
  @UpdateDateColumn({name:'updated_at',type:'timestamptz'}) updatedAt: Date;
}
export const LEGACY_ORGANIZATION_ID = '00000000-0000-4000-8000-000000000001';

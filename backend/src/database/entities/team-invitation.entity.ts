import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Relation, Unique, CreateDateColumn } from 'typeorm';
import { Organization } from './organization.entity';
@Entity('team_invitations')
@Unique('uq_invitation_hash',['tokenHash'])
export class TeamInvitation {
 @PrimaryGeneratedColumn('uuid') id:string;
 @Column({name:'organization_id',type:'uuid'}) organizationId:string;
 @ManyToOne(()=>Organization,{nullable:false,onDelete:'RESTRICT'}) @JoinColumn({name:'organization_id'}) organization:Relation<Organization>;
 @Column({type:'varchar',length:254}) email:string;
 @Column({type:'varchar',length:40}) role:string;
 @Column({name:'token_hash',type:'varchar',length:64}) tokenHash:string;
 @Column({name:'expires_at',type:'timestamptz'}) expiresAt:Date;
 @Column({name:'used_at',type:'timestamptz',nullable:true}) usedAt:Date|null;
 @CreateDateColumn({name:'created_at',type:'timestamptz'}) createdAt:Date;
}

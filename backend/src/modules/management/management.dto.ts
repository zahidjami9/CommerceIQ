import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsEmail, MaxLength, IsIn, IsString, IsUUID, Length, Matches } from 'class-validator';
const trim = ({value}: {value: unknown}) => typeof value === 'string' ? value.trim() : value;
export class StoreDto {
  @Transform(trim) @IsString() @Length(2,150) name: string;
  @Transform(trim) @IsString() @Length(2,100) @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) slug: string;
  @Transform(trim) @IsString() @Matches(/^[A-Z]{3}$/) currency: string;
  @Transform(trim) @IsString() @Length(0,500) address: string;
  @IsBoolean() isActive: boolean;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(100) businessType?:string;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(1000) businessDescription?:string;
}
export class UserUpdateDto {
  @IsIn(['STORE_MANAGER','INVENTORY_STAFF']) role: 'STORE_MANAGER'|'INVENTORY_STAFF';
  @IsBoolean() isActive: boolean;
}
export class AssignmentDto {
  @IsUUID() userId: string;
  @IsBoolean() isActive: boolean;
}

export class InvitationDto {
  @Transform(({value})=>typeof value==='string'?value.trim().toLowerCase():value) @IsEmail() @MaxLength(254) email:string;
  @IsIn(['STORE_MANAGER','INVENTORY_STAFF']) role:'STORE_MANAGER'|'INVENTORY_STAFF';
}
export class OrganizationDto { @Transform(trim) @IsString() @Length(2,150) name:string; }

export class StoreReviewDto {
 @IsIn(['APPROVED','REJECTED']) decision:'APPROVED'|'REJECTED';
 @IsOptional() @Transform(trim) @IsString() @MaxLength(1000) reason?:string;
}

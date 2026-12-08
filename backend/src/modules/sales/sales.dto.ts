import { Type } from 'class-transformer';
import { IsString, Length, IsOptional, IsUUID, IsEmail, IsInt, Min, Max, IsIn, IsArray, ArrayMinSize, ArrayMaxSize, ValidateNested } from 'class-validator';
export const statuses=['PENDING','CONFIRMED','SHIPPED','DELIVERED','CANCELLED'] as const;
export class CustomerDto {
 @IsString() @Length(2,150) fullName!:string;
 @IsOptional() @IsEmail() @Length(1,254) email?:string|null;
 @IsOptional() @IsString() @Length(0,40) phone?:string|null;
 @IsOptional() @IsString() @Length(0,2000) address?:string|null;
}
export class SalesQuery {
 @IsOptional() @IsString() @Length(0,100) q?:string;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100000) page?:number;
 @IsOptional() @IsIn(statuses) status?:string;
}
export class LookupQuery {
 @IsOptional() @IsString() @Length(0,100) q?:string;
}
export class LineDto {
 @IsUUID() productId!:string;
 @IsInt() @Min(1) @Max(1000000) quantity!:number;
}
export class CreateOrderDto {
 @IsOptional() @IsUUID() customerId?:string|null;
 @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({each:true}) @Type(()=>LineDto) items!:LineDto[];
}
export class StatusDto {
 @IsIn(['CONFIRMED','SHIPPED','DELIVERED','CANCELLED']) status!:string;
}

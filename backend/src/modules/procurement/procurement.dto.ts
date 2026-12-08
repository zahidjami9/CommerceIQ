import {Type} from 'class-transformer';
import {IsString,Length,IsOptional,IsEmail,IsBoolean,IsUUID,IsInt,Min,Max,IsIn,Matches,IsArray,ArrayMinSize,ArrayMaxSize,ValidateNested} from 'class-validator';
export const states=['DRAFT','APPROVED','ORDERED','PARTIALLY_RECEIVED','RECEIVED','CANCELLED'];
export class SupplierDto {
 @IsString() @Length(2,150) name!:string;
 @IsOptional() @IsEmail() @Length(1,254) email?:string|null;
 @IsOptional() @IsString() @Length(0,40) phone?:string|null;
 @IsOptional() @IsString() @Length(0,2000) address?:string|null;
 @IsBoolean() isActive!:boolean;
}
export class QueryDto { @IsOptional() @IsString() @Length(0,100) q?:string; @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100000) page?:number; @IsOptional() @IsIn(states) status?:string; }
export class LookupDto { @IsOptional() @IsString() @Length(0,100) q?:string; }
export class PurchaseLineDto { @IsUUID() productId!:string; @IsInt() @Min(1) @Max(1000000) quantity!:number; @IsString() @Matches(/^\d{1,12}(\.\d{1,2})?$/) unitCost!:string; }
export class PurchaseDto { @IsUUID() supplierId!:string; @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({each:true}) @Type(()=>PurchaseLineDto) items!:PurchaseLineDto[]; }
export class ChangeDto { @IsIn(['APPROVED','ORDERED','CANCELLED']) status!:string; }
export class ReceiveLineDto { @IsUUID() productId!:string; @IsInt() @Min(1) @Max(1000000) quantity!:number; @IsInt() @Min(0) @Max(1000000) expectedReceived!:number; }
export class ReceiveDto { @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({each:true}) @Type(()=>ReceiveLineDto) items!:ReceiveLineDto[]; }

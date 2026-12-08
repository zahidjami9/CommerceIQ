import {IsString,Length,MaxLength,IsInt,Min,Max,IsNumber,Matches,IsUUID,IsIn,IsBoolean} from 'class-validator';
import {Transform} from 'class-transformer';
const trim=({value}:{value:unknown})=>typeof value==='string'?value.trim():value;
export class ProfileDto { @Transform(trim) @IsString() @Length(2,150) companyName:string; @Transform(trim) @IsString() @Length(3,2000) description:string; @Transform(trim) @IsString() @Length(3,300) address:string; }
export class ListingDto { @Transform(trim) @IsString() @Length(2,180) name:string; @Transform(trim) @IsString() @Length(1,80) sku:string; @Transform(trim) @IsString() @MaxLength(2000) description:string; @IsNumber({maxDecimalPlaces:2}) @Min(0) @Max(999999999999) price:number; @Matches(/^[A-Z]{3}$/) currency:string; @IsInt() @Min(0) @Max(100000000) quantity:number; @IsInt() @Min(1) @Max(100000000) minOrder:number; @IsBoolean() isActive:boolean; }
export class ThreadDto { @IsUUID() storeId:string; @IsUUID() productId:string; }
export class MessageDto { @Transform(trim) @IsString() @Length(1,2000) body:string; }
export class ReviewDto { @IsIn(['APPROVED','REJECTED']) status:'APPROVED'|'REJECTED'; @Transform(trim) @IsString() @MaxLength(1000) reason:string; }

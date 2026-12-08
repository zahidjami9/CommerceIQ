import { Type } from 'class-transformer';
import { IsString, Length, IsOptional, IsUUID, IsBoolean, IsInt, Min, Max, Matches, IsIn } from 'class-validator';
export class CategoryDto {
 @IsString() @Length(1,120) name!:string;
 @IsOptional() @IsString() @Length(0,2000) description?:string;
}
export class ProductDto {
 @IsString() @Length(1,180) name!:string;
 @IsString() @Matches(/^[A-Za-z0-9._-]{1,80}$/) sku!:string;
 @IsOptional() @IsUUID() categoryId?:string|null;
 @IsOptional() @IsString() @Length(0,2000) description?:string;
 @IsString() @Matches(/^\d{1,12}(\.\d{1,2})?$/) price!:string;
 @IsString() @Matches(/^\d{1,12}(\.\d{1,2})?$/) costPrice!:string;
 @IsOptional() @IsString() @Length(0,500) @Matches(/^https?:\/\/[^\s]+$/i) imageUrl?:string|null;
 @IsBoolean() isActive!:boolean;
}
export class StockDto {
 @IsInt() @Min(-1000000000) @Max(1000000000) delta!:number;
 @IsInt() @Min(0) @Max(1000000000) reorderLevel!:number;
 @IsString() @Length(3,500) reason!:string;
}
export class CatalogQuery {
 @IsOptional() @IsString() @Length(0,100) q?:string;
 @IsOptional() @IsUUID() categoryId?:string;
 @IsOptional() @IsIn(['all','active','archived','low','out']) status?:string;
 @IsOptional() @IsIn(['name','sku','quantity','newest']) sort?:string;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100000) page?:number;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(50) limit?:number;
}

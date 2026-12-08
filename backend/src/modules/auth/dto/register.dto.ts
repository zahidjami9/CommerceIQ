import { IsIn, IsEmail, IsOptional, Matches, IsString, Length, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
export class RegisterDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @Length(2, 150)
  fullName: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail() @MaxLength(254)
  email: string;

  @IsString() @MinLength(8) @MaxLength(72)
  password: string;

  @IsOptional() @IsString() @Length(2,150)
  @Transform(({value}) => typeof value === "string" ? value.trim() : value)
  businessName?: string;

  @IsOptional() @IsIn(['owner','supplier'])
  accountType?: 'owner' | 'supplier';

  @IsOptional() @IsString() @Matches(/^[a-f0-9]{64}$/)
  inviteCode?: string;
}

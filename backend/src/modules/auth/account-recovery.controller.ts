import {Body,Controller,Post,UseGuards} from '@nestjs/common';
import {Throttle,ThrottlerGuard} from '@nestjs/throttler';
import {IsEmail,IsString,Matches,MaxLength,MinLength} from 'class-validator';
import {AccountRecoveryService} from './account-recovery.service';
class EmailDto {@IsEmail() @MaxLength(254) email:string;}
class VerifyDto extends EmailDto {@IsString() @Matches(/^\d{6}$/) code:string;}
class TokenDto {@IsString() @Matches(/^[a-f0-9]{64}$/) token:string;}
class ResetDto extends TokenDto {@IsString() @MinLength(8) @MaxLength(72) password:string;}
@Controller('auth') @UseGuards(ThrottlerGuard) @Throttle({default:{limit:5,ttl:60000}})
export class AccountRecoveryController {
 constructor(private readonly s:AccountRecoveryService){}
 @Post('request-verification') async request(@Body() d:EmailDto){await this.s.sendVerification(d.email);return {ok:true};}
 @Post('verify-email') verify(@Body() d:VerifyDto){return this.s.verifyCode(d.email,d.code);}
 @Post('forgot-password') forgot(@Body() d:EmailDto){return this.s.request(d.email,'RESET');}
 @Post('reset-password') reset(@Body() d:ResetDto){return this.s.consume(d.token,'RESET',d.password);}
}

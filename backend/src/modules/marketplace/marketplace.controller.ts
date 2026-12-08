import {IsInt,IsNumber,Min,Max,IsIn,IsUUID} from 'class-validator';
import {Body,Controller,Get,Param,ParseUUIDPipe,Patch,Post,Put,Query,UseGuards,DefaultValuePipe,ParseIntPipe} from '@nestjs/common';
import {JwtAuthGuard} from '../../common/guards/jwt-auth.guard';
import {CurrentUser} from '../../common/decorators/current-user.decorator';
import type {AuthUser} from '../auth/auth.types';
import {MarketplaceService} from './marketplace.service';
import {ProfileDto,ListingDto,ThreadDto,MessageDto,ReviewDto} from './marketplace.dto';
class QuoteDto {@IsInt() @Min(1) @Max(100000000) quantity:number; @IsNumber({maxDecimalPlaces:2}) @Min(0.01) @Max(999999999999.99) unitPrice:number;}
class QuoteDecisionDto {@IsIn(['ACCEPTED','REJECTED']) status:'ACCEPTED'|'REJECTED';}
class ConvertDto {@IsUUID() productId:string;}
@Controller('marketplace') @UseGuards(JwtAuthGuard)
export class MarketplaceController {
 constructor(private readonly s:MarketplaceService){}
 @Get('mine') mine(@CurrentUser() a:AuthUser):Promise<unknown>{return this.s.mine(a);}
 @Put('profile') profile(@CurrentUser() a:AuthUser,@Body() d:ProfileDto):Promise<unknown>{return this.s.profile(a,d);}
 @Get('reviews') reviews(@CurrentUser() a:AuthUser):Promise<unknown>{return this.s.reviews(a);}
 @Patch('reviews/:id') review(@CurrentUser() a:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Body() d:ReviewDto):Promise<unknown>{return this.s.review(a,id,d);}
 @Post('products') create(@CurrentUser() a:AuthUser,@Body() d:ListingDto):Promise<unknown>{return this.s.listing(a,d);}
 @Put('products/:id') edit(@CurrentUser() a:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Body() d:ListingDto):Promise<unknown>{return this.s.listing(a,d,id);}
 @Get('browse/:storeId') browse(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) id:string,@Query('q') q?:string):Promise<unknown>{return this.s.browse(a,id,typeof q==='string'?q:'');}
 @Post('threads') start(@CurrentUser() a:AuthUser,@Body() d:ThreadDto):Promise<unknown>{return this.s.start(a,d);}
 @Get('threads') threads(@CurrentUser() a:AuthUser):Promise<unknown>{return this.s.threads(a);}
 @Get('threads/:id/messages') messages(@CurrentUser() a:AuthUser,@Param('id',ParseUUIDPipe) id:string):Promise<unknown>{return this.s.messages(a,id);}
 @Post('threads/:id/messages') send(@CurrentUser() a:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Body() d:MessageDto):Promise<unknown>{return this.s.send(a,id,d);}
 @Get('threads/:id/quotes') quotes(@CurrentUser() a:AuthUser,@Param('id',ParseUUIDPipe) id:string):Promise<unknown>{return this.s.quotes(a,id);}
 @Post('threads/:id/quotes') propose(@CurrentUser() a:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Body() d:QuoteDto):Promise<unknown>{return this.s.propose(a,id,d);}
 @Patch('threads/:id/quotes/:qid') decide(@CurrentUser() a:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Param('qid',ParseUUIDPipe) qid:string,@Body() d:QuoteDecisionDto):Promise<unknown>{return this.s.decide(a,id,qid,d.status);}
 @Post('threads/:id/quotes/:qid/convert') convert(@CurrentUser() a:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Param('qid',ParseUUIDPipe) qid:string,@Body() d:ConvertDto):Promise<unknown>{return this.s.convert(a,id,qid,d.productId);}
 @Get('analytics/:storeId') analytics(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) id:string,@Query('days',new DefaultValuePipe(30),ParseIntPipe) days:number):Promise<unknown>{return this.s.analytics(a,id,days);}
}

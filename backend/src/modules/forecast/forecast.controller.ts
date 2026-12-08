import {Body,Controller,Get,Param,ParseUUIDPipe,Post,Query,UseGuards} from '@nestjs/common';
import {JwtAuthGuard} from '../../common/guards/jwt-auth.guard';
import {StoreAccessGuard} from '../../common/guards/store-access.guard';
import {RolesGuard} from '../../common/guards/roles.guard';
import {Roles} from '../../common/decorators/roles.decorator';
import {RoleName} from '../../common/enums/role.enum';
import {CurrentUser} from '../../common/decorators/current-user.decorator';
import type {AuthUser} from '../auth/auth.types';
import {ForecastDto} from './forecast.dto';
import {ForecastService} from './forecast.service';
@Controller('stores/:storeId/forecast')
@UseGuards(JwtAuthGuard,StoreAccessGuard,RolesGuard)
@Roles(RoleName.SUPER_ADMIN,RoleName.BUSINESS_OWNER,RoleName.STORE_MANAGER)
export class ForecastController {
 constructor(private readonly service:ForecastService){}
 @Get('products') products(@Param('storeId',ParseUUIDPipe) s:string,@Query('q') q?:string):Promise<unknown>{return this.service.products(s,typeof q==='string'?q.slice(0,100):'');}
 @Post('run') run(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Body() d:ForecastDto):Promise<unknown>{return this.service.run(a,s,d);}
}

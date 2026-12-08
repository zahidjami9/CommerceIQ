import { Body,Controller,Delete,Get,Param,ParseUUIDPipe,Patch,Post,Put,Query,UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { StoreAccessGuard } from '../../common/guards/store-access.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName } from '../../common/enums/role.enum';
import type { AuthUser } from '../auth/auth.types';
import { SalesService, type CustomerRow, type OrderRow, type OrderDetail, type Lookup, type Page, type Result } from './sales.service';
import { CustomerDto, SalesQuery, LookupQuery, CreateOrderDto, StatusDto } from './sales.dto';
@Controller('stores/:storeId/sales')
@UseGuards(JwtAuthGuard,StoreAccessGuard,RolesGuard)
@Roles(RoleName.SUPER_ADMIN,RoleName.BUSINESS_OWNER,RoleName.STORE_MANAGER)
export class SalesController {
 constructor(private readonly sales:SalesService){}
 @Get('customers') customers(@Param('storeId',ParseUUIDPipe) s:string,@Query() q:SalesQuery):Promise<Page<CustomerRow>>{return this.sales.customers(s,q);}
 @Post('customers') createCustomer(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Body() d:CustomerDto):Promise<Result>{return this.sales.saveCustomer(a,s,d);}
 @Put('customers/:id') updateCustomer(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string,@Body() d:CustomerDto):Promise<Result>{return this.sales.saveCustomer(a,s,d,id);}
 @Delete('customers/:id') deleteCustomer(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string):Promise<Result>{return this.sales.deleteCustomer(a,s,id);}
 @Get('orders') orders(@Param('storeId',ParseUUIDPipe) s:string,@Query() q:SalesQuery):Promise<Page<OrderRow>>{return this.sales.orders(s,q);}
 @Get('lookup') lookup(@Param('storeId',ParseUUIDPipe) s:string,@Query() q:LookupQuery):Promise<Lookup>{return this.sales.lookup(s,q.q);}
 @Get('orders/:id') detail(@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string):Promise<OrderDetail>{return this.sales.detail(s,id);}
 @Post('orders') createOrder(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Body() d:CreateOrderDto):Promise<Result>{return this.sales.create(a,s,d);}
 @Patch('orders/:id/status') status(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string,@Body() d:StatusDto):Promise<Result>{return this.sales.status(a,s,id,d);}
}

import {Body,Controller,Get,Param,ParseUUIDPipe,Patch,Post,Put,Query,UseGuards} from '@nestjs/common';
import {JwtAuthGuard} from '../../common/guards/jwt-auth.guard';
import {StoreAccessGuard} from '../../common/guards/store-access.guard';
import {RolesGuard} from '../../common/guards/roles.guard';
import {Roles} from '../../common/decorators/roles.decorator';
import {CurrentUser} from '../../common/decorators/current-user.decorator';
import {RoleName} from '../../common/enums/role.enum';
import type {AuthUser} from '../auth/auth.types';
import {ProcurementService,type Page,type SupplierRow,type PurchaseRow,type PurchaseDetail,type Lookup,type Result} from './procurement.service';
import {SupplierDto,QueryDto,LookupDto,PurchaseDto,ChangeDto,ReceiveDto} from './procurement.dto';
@Controller('stores/:storeId/procurement') @UseGuards(JwtAuthGuard,StoreAccessGuard,RolesGuard) @Roles(RoleName.SUPER_ADMIN,RoleName.BUSINESS_OWNER,RoleName.STORE_MANAGER)
export class ProcurementController {
 constructor(private readonly svc:ProcurementService){}
 @Get('suppliers') suppliers(@Param('storeId',ParseUUIDPipe) s:string,@Query() q:QueryDto):Promise<Page<SupplierRow>>{return this.svc.suppliers(s,q);}
 @Post('suppliers') createSupplier(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Body() d:SupplierDto):Promise<Result>{return this.svc.saveSupplier(a,s,d);}
 @Put('suppliers/:id') editSupplier(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string,@Body() d:SupplierDto):Promise<Result>{return this.svc.saveSupplier(a,s,d,id);}
 @Get('purchases') purchases(@Param('storeId',ParseUUIDPipe) s:string,@Query() q:QueryDto):Promise<Page<PurchaseRow>>{return this.svc.purchases(s,q);}
 @Get('lookup') lookup(@Param('storeId',ParseUUIDPipe) s:string,@Query() q:LookupDto):Promise<Lookup>{return this.svc.lookup(s,q.q);}
 @Get('purchases/:id') detail(@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string):Promise<PurchaseDetail>{return this.svc.detail(s,id);}
 @Post('purchases') create(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Body() d:PurchaseDto):Promise<Result>{return this.svc.create(a,s,d);}
 @Patch('purchases/:id/status') change(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string,@Body() d:ChangeDto):Promise<Result>{return this.svc.change(a,s,id,d);}
 @Post('purchases/:id/receive') receive(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string,@Body() d:ReceiveDto):Promise<Result>{return this.svc.receive(a,s,id,d);}
}

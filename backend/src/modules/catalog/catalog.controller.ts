import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { StoreAccessGuard } from '../../common/guards/store-access.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName } from '../../common/enums/role.enum';
import type { AuthUser } from '../auth/auth.types';
import { CatalogService, type CatalogPage, type Result, type MovementRow } from './catalog.service';
import { CatalogQuery, CategoryDto, ProductDto, StockDto } from './catalog.dto';
const editors=[RoleName.SUPER_ADMIN,RoleName.BUSINESS_OWNER,RoleName.STORE_MANAGER];
@Controller('stores/:storeId/catalog')
@UseGuards(JwtAuthGuard,StoreAccessGuard,RolesGuard)
export class CatalogController{
 constructor(private readonly catalog:CatalogService){}
 @Get() list(@CurrentUser() actor:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Query() q:CatalogQuery):Promise<CatalogPage>{return this.catalog.list(actor,s,q);}
 @Post('categories') @Roles(...editors) category(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Body() d:CategoryDto):Promise<Result>{return this.catalog.saveCategory(a,s,d);}
 @Put('categories/:id') @Roles(...editors) editCategory(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string,@Body() d:CategoryDto):Promise<Result>{return this.catalog.saveCategory(a,s,d,id);}
 @Delete('categories/:id') @Roles(...editors) removeCategory(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string):Promise<Result>{return this.catalog.deleteCategory(a,s,id);}
 @Post('products') @Roles(...editors) create(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Body() d:ProductDto):Promise<Result>{return this.catalog.saveProduct(a,s,d);}
 @Put('products/:id') @Roles(...editors) update(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string,@Body() d:ProductDto):Promise<Result>{return this.catalog.saveProduct(a,s,d,id);}
 @Post('products/:id/stock') adjust(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string,@Body() d:StockDto):Promise<Result>{return this.catalog.adjust(a,s,id,d);}
 @Get('products/:id/history') history(@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string):Promise<MovementRow[]>{return this.catalog.history(s,id);}
}

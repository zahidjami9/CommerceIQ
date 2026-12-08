import {Controller,Get,Post,Patch,Param,ParseUUIDPipe,Query,UseGuards,UseInterceptors,UploadedFile,StreamableFile,Header} from '@nestjs/common';
import {FileInterceptor} from '@nestjs/platform-express';
import {JwtAuthGuard} from '../../common/guards/jwt-auth.guard';
import {StoreAccessGuard} from '../../common/guards/store-access.guard';
import {RolesGuard} from '../../common/guards/roles.guard';
import {Roles} from '../../common/decorators/roles.decorator';
import {RoleName} from '../../common/enums/role.enum';
import {CurrentUser} from '../../common/decorators/current-user.decorator';
import type {AuthUser} from '../auth/auth.types';
import {ToolsService,type Upload} from './tools.service';
const editors=[RoleName.SUPER_ADMIN,RoleName.BUSINESS_OWNER,RoleName.STORE_MANAGER];
@Controller('notifications') @UseGuards(JwtAuthGuard)
export class InboxController {constructor(private readonly service:ToolsService){} @Get() list(@CurrentUser() a:AuthUser):Promise<unknown>{return this.service.inbox(a);} @Patch(':id/read') read(@CurrentUser() a:AuthUser,@Param('id',ParseUUIDPipe) id:string):Promise<unknown>{return this.service.read(a,id);}}
@Controller('stores/:storeId/tools') @UseGuards(JwtAuthGuard,StoreAccessGuard,RolesGuard) @Roles(...editors,RoleName.INVENTORY_STAFF)
export class ToolsController {constructor(private readonly service:ToolsService){}
 @Post('alerts') alerts(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string):Promise<unknown>{return this.service.alerts(a,s);}
 @Get('search') search(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Query('q') q:unknown):Promise<unknown>{return this.service.search(a,s,q);}
 @Get('audit') @Roles(...editors) audit(@Param('storeId',ParseUUIDPipe) s:string):Promise<unknown>{return this.service.audit(s);}
 @Post('products/:id/image') @Roles(...editors) @UseInterceptors(FileInterceptor('file',{limits:{fileSize:2*1024*1024,files:1,fields:0,parts:2}})) upload(@CurrentUser() a:AuthUser,@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string,@UploadedFile() file:Upload):Promise<unknown>{return this.service.upload(a,s,id,file);}
 @Get('products/:id/qr') @Header('X-Content-Type-Options','nosniff') qr(@Param('storeId',ParseUUIDPipe) s:string,@Param('id',ParseUUIDPipe) id:string):Promise<StreamableFile>{return this.service.qr(s,id);}
}
@Controller('media/products') export class MediaController {constructor(private readonly service:ToolsService){} @Get(':name') @Header('X-Content-Type-Options','nosniff') @Header('Content-Security-Policy',"default-src 'none'; sandbox") media(@Param('name') name:string):Promise<StreamableFile>{return this.service.media(name);}}

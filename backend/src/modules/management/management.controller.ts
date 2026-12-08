import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleName } from '../../common/enums/role.enum';
import type { AuthUser } from '../auth/auth.types';
import { ManagementService, type ManagementSnapshot, type MutationResult, type InvitationResult } from './management.service';
import { StoreDto, UserUpdateDto, AssignmentDto, InvitationDto, OrganizationDto, StoreReviewDto } from './management.dto';
@Controller('management')
@UseGuards(JwtAuthGuard,RolesGuard)
@Roles(RoleName.SUPER_ADMIN,RoleName.BUSINESS_OWNER)
export class ManagementController {
  constructor(private readonly management:ManagementService) {}
  @Get() snapshot(@CurrentUser() actor:AuthUser):Promise<ManagementSnapshot>{return this.management.snapshot(actor); }
  @Post('invitations') invite(@CurrentUser() actor:AuthUser,@Body() dto:InvitationDto):Promise<InvitationResult>{return this.management.invite(actor,dto);}
  @Patch('organization') rename(@CurrentUser() actor:AuthUser,@Body() dto:OrganizationDto):Promise<MutationResult>{return this.management.rename(actor,dto); }
  @Post('stores') create(@CurrentUser() actor:AuthUser,@Body() dto:StoreDto):Promise<MutationResult>{return this.management.saveStore(actor,dto);}
  @Put('stores/:id') update(@CurrentUser() actor:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Body() dto:StoreDto):Promise<MutationResult>{return this.management.saveStore(actor,dto,id);}
  @Patch('stores/:id/review') @Roles(RoleName.SUPER_ADMIN) review(@CurrentUser() actor:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Body() dto:StoreReviewDto):Promise<MutationResult>{return this.management.review(actor,id,dto);}
  @Patch('users/:id') updateUser(@CurrentUser() actor:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Body() dto:UserUpdateDto):Promise<MutationResult>{return this.management.updateUser(actor,id,dto);}
  @Put('stores/:id/members') assign(@CurrentUser() actor:AuthUser,@Param('id',ParseUUIDPipe) id:string,@Body() dto:AssignmentDto):Promise<MutationResult>{return this.management.assign(actor,id,dto);}
}

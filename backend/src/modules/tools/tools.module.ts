import {Module} from '@nestjs/common';
import {AuthModule} from '../auth/auth.module';
import {InboxController,ToolsController,MediaController} from './tools.controller';
import {ToolsService} from './tools.service';
@Module({imports:[AuthModule],controllers:[InboxController,ToolsController,MediaController],providers:[ToolsService]})
export class ToolsModule {}

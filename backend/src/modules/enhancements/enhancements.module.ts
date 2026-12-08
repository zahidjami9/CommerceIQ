import {Module} from '@nestjs/common';
import {AuthModule} from '../auth/auth.module';
import {EnhancementsController} from './enhancements.controller';
@Module({imports:[AuthModule],controllers:[EnhancementsController]})
export class EnhancementsModule {}

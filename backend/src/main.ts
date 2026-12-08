import { JwtService } from '@nestjs/jwt';
import { AuthService } from './modules/auth/auth.service';
import { attachChat } from './modules/marketplace/live-chat';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: config.get<string>('FRONTEND_URL') || 'http://localhost:5173' });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));
  attachChat(app.getHttpServer(),app.get(JwtService),app.get(AuthService),config.get<string>('FRONTEND_URL') || 'http://localhost:5173');
  await app.listen(Number(config.get('PORT') || 3000));
}
void bootstrap();

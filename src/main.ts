import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Telegraf } from 'telegraf';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Telegraf ni alohida ishga tushirish (nestjs-telegraf ichida avto launch qilinadi)
  // Agar kerak bo'lsa webhook qo'yish mumkin

  await app.listen(config.get('PORT') || 3000);
  console.log(`Bot ishga tushdi | PORT: ${config.get('PORT') || 3000}`);
}
bootstrap();
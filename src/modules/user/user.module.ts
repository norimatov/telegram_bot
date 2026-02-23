import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { User } from '../../database/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([User])  // ✅ User entity TypeORM ga ro'yxatdan o'tkazilgan
  ],
  providers: [
    UserService,  // ✅ Service providerda
  ],
  controllers: [
    UserController,  // ✅ Controller (agar kerak bo'lsa)
  ],
  exports: [
    UserService,  // ✅ Boshqa modullarda ishlatish uchun export
  ]
})
export class UserModule {}
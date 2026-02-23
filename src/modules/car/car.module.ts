// src/modules/car/car.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Car } from '../../database/entities/car.entity';
import { CarService } from './car.service';
import { CarController } from './car.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Car])],
  providers: [CarService],
  controllers: [CarController],
  exports: [TypeOrmModule, CarService] // TypeOrmModule ni eksport qilish MUHIM!
})
export class CarModule {}
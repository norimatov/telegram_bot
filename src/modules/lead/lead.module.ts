// src/modules/lead/lead.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LeadService } from './lead.service';
import { LeadController } from './lead.controller';
import { Lead } from '../../database/entities/lead.entity';
import { CarInsurance } from '../../database/entities/insurance.entity';
import { User } from '../../database/entities/user.entity';
import { CarModule } from '../car/car.module'; // CarModule ni import
import { KpiModule } from '../kpi/kpi.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Lead,
      CarInsurance,
      User
    ]),
    CarModule, // CarModule ni import qilish
    KpiModule
  ],
  providers: [LeadService],
  controllers: [LeadController],
  exports: [LeadService]
})
export class LeadModule {}
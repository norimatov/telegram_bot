// src/modules/bot/bot.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BotService } from './bot.service';
import { BotUpdate } from './bot.update';
import { AddCarScene } from './scenes/add-car.scene';
import { MyStatsScene } from './scenes/my-stats.scene';
import { RulesScene } from './scenes/rules.scene';
import { MainKeyboard } from './keyboards/main.keyboard';
import { AdminKeyboard } from './keyboards/admin.keyboard';
import { OperatorKeyboard } from './keyboards/operator.keyboard';
import { RegistrarGuard } from './guards/registrar.guard';
import { OperatorGuard } from './guards/operator.guard';
import { AdminGuard } from './guards/admin.guard';
import { User } from '../../database/entities/user.entity';
import { Car } from '../../database/entities/car.entity';
import { CarInsurance } from '../../database/entities/insurance.entity';
import { Lead } from '../../database/entities/lead.entity';
import { Kpi } from '../../database/entities/kpi.entity';
import { DailyStat } from '../../database/entities/daily-stat.entity';

// 🔥 Service lar import
import { UserService } from '../user/user.service';
import { CarService } from '../car/car.service';
import { InsuranceService } from '../insurance/insurance.service';
import { LeadService } from '../lead/lead.service';
import { KpiService } from '../kpi/kpi.service';

// Module lar
import { ConfigModule } from '../../config/config.module';

// 🔥 QO'SHIMCHA: UserModule, CarModule, InsuranceModule, LeadModule, KpiModule
// Agar bu modullar o'zlarida TypeOrmModule.forFeature() bilan kelgan bo'lsa
import { UserModule } from '../user/user.module';
import { CarModule } from '../car/car.module';
import { InsuranceModule } from '../insurance/insurance.module';
import { LeadModule } from '../lead/lead.module';
import { KpiModule } from '../kpi/kpi.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Car,
      CarInsurance,
      Lead,
      Kpi,
      DailyStat
    ]),
    ConfigModule,
    
    // 🔥 MUHIM: Service larning o'z modullarini import qilish
    // Bu ularning dependency lari to'g'ri ishlashi uchun
    UserModule,
    CarModule,
    InsuranceModule,
    LeadModule,
    KpiModule,
  ],
  providers: [
    // Services
    BotService,
    BotUpdate,
    
    // Scenes
    AddCarScene,
    MyStatsScene,
    RulesScene,
    
    // Keyboards
    MainKeyboard,
    AdminKeyboard,
    OperatorKeyboard,
    
    // Guards
    RegistrarGuard,
    OperatorGuard,
    AdminGuard,
    
    // 🔥 Service lar (module lardan keladi, lekin providerda bo'lishi shart EMAS)
    // UserService,      // UserModule dan keladi
    // CarService,       // CarModule dan keladi
    // InsuranceService, // InsuranceModule dan keladi
    // LeadService,      // LeadModule dan keladi
    // KpiService,       // KpiModule dan keladi
  ],
  exports: [
    BotService,
    MainKeyboard,
    AdminKeyboard,
    OperatorKeyboard,
  ]
})
export class BotModule {}
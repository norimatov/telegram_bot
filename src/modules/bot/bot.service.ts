import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { Kpi } from '../../database/entities/kpi.entity';
import { KPI } from '../../common/constants/kpi.constants';
import { ConfigService } from '../../config/config.service';

@Injectable()
export class BotService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Kpi) private kpiRepo: Repository<Kpi>,
    private configService: ConfigService,
  ) {}

  async findOrCreateUser(telegramUser: any): Promise<User> {
    const telegramId = String(telegramUser.id); // ✅ string
    
    // 🔍 DEBUG
    console.log('👤 Telegram ID:', telegramId);
    
    let user = await this.userRepo.findOne({
      where: { telegramId } // ✅ endi string bilan solishtiradi
    });

    if (!user) {
      const adminIds = this.configService.adminIds.map(id => String(id));
      
      console.log('📋 Admin IDs (string):', adminIds);
      console.log('🔍 Is admin?', adminIds.includes(telegramId));
      
      const role = adminIds.includes(telegramId) ? 'admin' : 'registrar';
      
      console.log('🎯 Assigned role:', role);
      
      const newUser = new User();
      newUser.telegramId = telegramId; // ✅ string
      newUser.username = telegramUser.username;
      newUser.firstName = telegramUser.first_name;
      newUser.lastName = telegramUser.last_name;
      newUser.role = role;
      newUser.isActive = true;
      
      user = await this.userRepo.save(newUser);
      console.log('✅ Yangi user yaratildi:', user);
    } else {
      console.log('👤 Mavjud user:', {
        id: user.id,
        telegramId: user.telegramId,
        role: user.role,
        firstName: user.firstName
      });
    }

    return user;
  }

  async addKpi(userId: number, amount: number, action: string, referenceId?: number): Promise<Kpi> {
    const kpi = new Kpi();
    kpi.userId = userId;
    kpi.actionType = action;
    kpi.points = 1;
    kpi.amount = amount;
    kpi.referenceId = referenceId;
    kpi.referenceType = action;
    return this.kpiRepo.save(kpi);
  }

  async updateUserRole(telegramId: string, newRole: string): Promise<User> {
    const user = await this.userRepo.findOne({ 
      where: { telegramId } // ✅ string
    });
    
    if (!user) {
      throw new Error('User topilmadi');
    }
    
    user.role = newRole;
    return this.userRepo.save(user);
  }

  async getAllUsers(): Promise<User[]> {
    return this.userRepo.find({
      select: ['id', 'telegramId', 'firstName', 'username', 'role', 'isActive']
    });
  }

  async deactivateUser(telegramId: string): Promise<void> {
    await this.userRepo.update(
      { telegramId }, // ✅ string
      { isActive: false }
    );
  }

  async activateUser(telegramId: string): Promise<void> {
    await this.userRepo.update(
      { telegramId }, // ✅ string
      { isActive: true }
    );
  }

  getRules(): string {
    return '📋 QOIDALAR:\n\n' +
           '1️⃣ Avtomobil raqami: 01A123BB\n' +
           '2️⃣ Telefon raqami: 998901234567\n' +
           '3️⃣ Sug\'urta muddati: Kalendardan tanlanadi\n' +
           '4️⃣ 1 ta avtomobil = 2500 so\'m\n' +
           '5️⃣ Takroriy raqam qo\'shilmaydi\n\n' +
           '👑 Admin bo\'lish uchun @admin ga murojaat qiling';
  }
}
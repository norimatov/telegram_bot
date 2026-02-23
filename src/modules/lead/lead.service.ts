import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThan } from 'typeorm';
import { Lead } from '../../database/entities/lead.entity';
import { CarInsurance } from '../../database/entities/insurance.entity';
import { User } from '../../database/entities/user.entity';
import { Car } from '../../database/entities/car.entity';
import { KpiService } from '../kpi/kpi.service';
import { DateUtil } from '../../common/utils/date.util';
import { KPI } from '../../common/constants/kpi.constants';

@Injectable()
export class LeadService {
  private readonly logger = new Logger(LeadService.name);

  constructor(
    @InjectRepository(Lead) private leadRepo: Repository<Lead>,
    @InjectRepository(CarInsurance) private insuranceRepo: Repository<CarInsurance>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Car) private carRepo: Repository<Car>,
    private kpiService: KpiService,
  ) {}

  // ============== LEAD YARATISH ==============
  async createLead(data: {
    carId: number;
    insuranceId: number;
    operatorId?: number;
    leadType: 'HOT' | 'WARM' | 'COLD';
    daysRemaining: number;
  }): Promise<Lead> {
    const lead = new Lead();
    lead.carId = data.carId;
    lead.insuranceId = data.insuranceId;
    lead.operatorId = data.operatorId;
    lead.leadType = data.leadType;
    lead.daysRemaining = data.daysRemaining;
    lead.status = 'new';

    const savedLead = await this.leadRepo.save(lead);
    this.logger.log(`✅ Yangi lead yaratildi: #${savedLead.id} - ${data.leadType}`);
    
    return savedLead;
  }

  // ============== BIR NECHTA LEAD YARATISH ==============
  async createLeadsForInsurance(insurance: CarInsurance): Promise<Lead[]> {
    const daysLeft = DateUtil.daysRemaining(insurance.endDate);
    let leadType: 'HOT' | 'WARM' | 'COLD';
    
    if (daysLeft <= 10) leadType = 'HOT';
    else if (daysLeft <= 30) leadType = 'WARM';
    else leadType = 'COLD';

    const operators = await this.userRepo.find({
      where: { 
        role: 'operator', 
        isActive: true 
      }
    });

    const leads: Lead[] = [];

    for (const operator of operators) {
      const existingLead = await this.leadRepo.findOne({
        where: {
          insuranceId: insurance.id,
          operatorId: operator.id,
          status: 'new'
        }
      });

      if (!existingLead) {
        const lead = await this.createLead({
          carId: insurance.carId,
          insuranceId: insurance.id,
          operatorId: operator.id,
          leadType,
          daysRemaining: daysLeft
        });
        leads.push(lead);
      }
    }

    return leads;
  }

  // ============== HOT LEADLAR ==============
  async getHotLeads(operatorId: number): Promise<Lead[]> {
    return this.leadRepo.find({
      where: {
        operatorId,
        leadType: 'HOT',
        status: 'new'
      },
      relations: ['car', 'insurance'],
      order: { 
        daysRemaining: 'ASC',
        createdAt: 'ASC' 
      }
    });
  }

  // ============== HOT LEADLAR SONI ==============
  async getHotLeadsCount(operatorId: number): Promise<number> {
    return this.leadRepo.count({
      where: {
        operatorId,
        leadType: 'HOT',
        status: 'new'
      }
    });
  }

  // ============== WARM LEADLAR ==============
  async getWarmLeads(operatorId: number): Promise<Lead[]> {
    return this.leadRepo.find({
      where: {
        operatorId,
        leadType: 'WARM',
        status: 'new'
      },
      relations: ['car', 'insurance'],
      order: { 
        daysRemaining: 'ASC',
        createdAt: 'ASC' 
      }
    });
  }

  // ============== WARM LEADLAR SONI ==============
  async getWarmLeadsCount(operatorId: number): Promise<number> {
    return this.leadRepo.count({
      where: {
        operatorId,
        leadType: 'WARM',
        status: 'new'
      }
    });
  }

  // ============== COLD LEADLAR ==============
  async getColdLeads(operatorId: number): Promise<Lead[]> {
    return this.leadRepo.find({
      where: {
        operatorId,
        leadType: 'COLD',
        status: 'new'
      },
      relations: ['car', 'insurance'],
      order: { 
        daysRemaining: 'ASC',
        createdAt: 'ASC' 
      }
    });
  }

  // ============== COLD LEADLAR SONI ==============
  async getColdLeadsCount(operatorId: number): Promise<number> {
    return this.leadRepo.count({
      where: {
        operatorId,
        leadType: 'COLD',
        status: 'new'
      }
    });
  }

  // ============== OPERATORNING BARCHA LEADLARI ==============
  async getOperatorLeads(operatorId: number): Promise<Lead[]> {
    return this.leadRepo.find({
      where: { operatorId },
      relations: ['car', 'insurance'],
      order: { createdAt: 'DESC' }
    });
  }

  // ============== LEAD STATUSINI YANGILASH ==============
  async updateLeadStatus(
    leadId: number, 
    status: string, 
    operatorId: number,
    notes?: string
  ): Promise<Lead> {
    const lead = await this.leadRepo.findOne({
      where: { id: leadId },
      relations: ['insurance', 'car']
    });

    if (!lead) {
      throw new Error('Lead topilmadi');
    }

    const oldStatus = lead.status;
    
    lead.status = status;
    lead.updatedAt = new Date();
    
    if (notes) {
      lead.notes = notes;
    }

    if (status === 'closed') {
      lead.closedAt = new Date();
      
      let amount = 5000; // default perClose
      
      if (lead.leadType === 'HOT') {
        amount = 7000;
      } else if (lead.leadType === 'WARM') {
        amount = 5000;
      } else if (lead.leadType === 'COLD') {
        amount = 3000;
      }

      await this.kpiService.addOperatorKpi(operatorId, leadId, amount);
      
      if (lead.insurance) {
        lead.insurance.status = 'renewed';
        await this.insuranceRepo.save(lead.insurance);
        this.logger.log(`✅ Sug'urta yangilandi: #${lead.insurance.id}`);
      }
    }

    const updatedLead = await this.leadRepo.save(lead);
    this.logger.log(`📊 Lead status o'zgartirildi: #${leadId} ${oldStatus} -> ${status}`);
    
    return updatedLead;
  }

  // ============== BIR NECHTA LEAD STATUSINI YANGILASH ==============
  async bulkUpdateStatus(
    leadIds: number[],
    status: string,
    operatorId: number
  ): Promise<number> {
    let updated = 0;
    
    for (const leadId of leadIds) {
      try {
        await this.updateLeadStatus(leadId, status, operatorId);
        updated++;
      } catch (error) {
        this.logger.error(`Lead #${leadId} yangilashda xatolik: ${error.message}`);
      }
    }
    
    return updated;
  }

  // ============== LEAD NI OPERATORGA BIRIKTIRISH ==============
  async assignLead(leadId: number, operatorId: number): Promise<Lead> {
    const lead = await this.leadRepo.findOne({
      where: { id: leadId }
    });

    if (!lead) {
      throw new Error('Lead topilmadi');
    }

    lead.operatorId = operatorId;
    lead.status = 'inProgress';
    
    const updatedLead = await this.leadRepo.save(lead);
    this.logger.log(`👤 Lead #${leadId} operator #${operatorId} ga biriktirildi`);
    
    return updatedLead;
  }

  // ============== MUDDATI TUGAGAN LEADLAR ==============
  async getExpiredLeads(): Promise<Lead[]> {
    const today = new Date();
    
    return this.leadRepo.find({
      where: {
        insurance: {
          endDate: LessThan(today)
        },
        status: 'new'
      },
      relations: ['insurance', 'car']
    });
  }

  // ============== MUDDATI YAQINLASHGAN LEADLAR ==============
  async getExpiringLeads(days: number): Promise<Lead[]> {
    const targetDate = DateUtil.getDateRange(days);
    
    return this.leadRepo.find({
      where: {
        insurance: {
          endDate: LessThan(targetDate)
        },
        status: 'new'
      },
      relations: ['insurance', 'car']
    });
  }

  // ============== OPERATOR STATISTIKASI ==============
  async getOperatorStats(operatorId: number): Promise<any> {
    const leads = await this.leadRepo.find({
      where: { operatorId }
    });

    const today = DateUtil.getToday();
    const monthStart = DateUtil.getMonthStart();

    const todayLeads = leads.filter(l => 
      new Date(l.createdAt) >= today
    );

    const monthLeads = leads.filter(l => 
      new Date(l.createdAt) >= monthStart
    );

    const closedLeads = leads.filter(l => l.status === 'closed').length;
    const totalLeads = leads.length;

    return {
      total: {
        all: totalLeads,
        hot: leads.filter(l => l.leadType === 'HOT').length,
        warm: leads.filter(l => l.leadType === 'WARM').length,
        cold: leads.filter(l => l.leadType === 'COLD').length,
        closed: closedLeads
      },
      today: {
        all: todayLeads.length,
        closed: todayLeads.filter(l => l.status === 'closed').length,
        postponed: todayLeads.filter(l => l.status === 'postponed').length,
        rejected: todayLeads.filter(l => l.status === 'rejected').length
      },
      month: {
        all: monthLeads.length,
        closed: monthLeads.filter(l => l.status === 'closed').length,
        postponed: monthLeads.filter(l => l.status === 'postponed').length,
        rejected: monthLeads.filter(l => l.status === 'rejected').length
      },
      performance: {
        conversionRate: totalLeads > 0 
          ? Number(((closedLeads / totalLeads) * 100).toFixed(1))
          : 0,
        avgResponseTime: await this.calculateAvgResponseTime(operatorId),
        hotConversion: await this.calculateHotConversion(operatorId)
      }
    };
  }

  // ============== O'RTACHA JAVOB BERISH VAQTI ==============
  private async calculateAvgResponseTime(operatorId: number): Promise<number> {
    const leads = await this.leadRepo.find({
      where: {
        operatorId,
        status: 'closed'
      }
    });

    if (leads.length === 0) return 0;

    let totalTime = 0;
    let count = 0;

    for (const lead of leads) {
      if (lead.closedAt) {
        const created = new Date(lead.createdAt).getTime();
        const closed = new Date(lead.closedAt).getTime();
        totalTime += (closed - created) / (1000 * 60);
        count++;
      }
    }

    return count > 0 ? Math.round(totalTime / count) : 0;
  }

  // ============== HOT LEAD KONVERSIYASI ==============
  private async calculateHotConversion(operatorId: number): Promise<number> {
    const hotLeads = await this.leadRepo.find({
      where: {
        operatorId,
        leadType: 'HOT'
      }
    });

    if (hotLeads.length === 0) return 0;

    const closedHotLeads = hotLeads.filter(l => l.status === 'closed').length;
    return Number(((closedHotLeads / hotLeads.length) * 100).toFixed(1));
  }

  // ============== BARCHA OPERATORLAR REYTINGI ==============
  async getOperatorsRating(): Promise<any[]> {
    const operators = await this.userRepo.find({
      where: { 
        role: 'operator', 
        isActive: true 
      },
      relations: ['leads']
    });

    const monthStart = DateUtil.getMonthStart();

    const rating = operators.map(operator => {
      const monthLeads = operator.leads?.filter(l => 
        new Date(l.createdAt) >= monthStart
      ) || [];

      const closedLeads = monthLeads.filter(l => l.status === 'closed');
      const hotClosed = closedLeads.filter(l => l.leadType === 'HOT').length;
      const warmClosed = closedLeads.filter(l => l.leadType === 'WARM').length;
      const coldClosed = closedLeads.filter(l => l.leadType === 'COLD').length;

      const totalAmount = 
        hotClosed * 7000 +
        warmClosed * 5000 +
        coldClosed * 3000;

      return {
        id: operator.id,
        name: operator.firstName || operator.username || 'No name',
        username: operator.username,
        phone: operator.phone,
        totalLeads: monthLeads.length,
        closedLeads: closedLeads.length,
        hotClosed,
        warmClosed,
        coldClosed,
        conversionRate: monthLeads.length > 0 
          ? Number(((closedLeads.length / monthLeads.length) * 100).toFixed(1))
          : 0,
        totalEarned: totalAmount,
        avgPerLead: closedLeads.length > 0 
          ? Math.round(totalAmount / closedLeads.length)
          : 0
      };
    });

    return rating.sort((a, b) => b.totalEarned - a.totalEarned);
  }

  // ============== LEAD QIDIRISH ==============
  async searchLeads(query: string): Promise<Lead[]> {
    return this.leadRepo
      .createQueryBuilder('lead')
      .leftJoinAndSelect('lead.car', 'car')
      .leftJoinAndSelect('lead.insurance', 'insurance')
      .leftJoinAndSelect('lead.operator', 'operator')
      .where('car.plateNumber ILIKE :query', { query: `%${query}%` })
      .orWhere('car.ownerPhone ILIKE :query', { query: `%${query}%` })
      .orWhere('operator.username ILIKE :query', { query: `%${query}%` })
      .orWhere('lead.notes ILIKE :query', { query: `%${query}%` })
      .orderBy('lead.createdAt', 'DESC')
      .getMany();
  }

  // ============== LEAD NI O'CHIRISH (SOFT DELETE) ==============
  async softDeleteLead(leadId: number): Promise<void> {
    await this.leadRepo.update(leadId, {
      status: 'rejected',
      notes: 'Lead o\'chirildi',
      updatedAt: new Date()
    });
    
    this.logger.log(`🗑️ Lead #${leadId} o'chirildi`);
  }

  // ============== KUNLIK HISOBOT ==============
  async getDailyReport(date?: Date): Promise<any> {
    const reportDate = date || DateUtil.getToday();
    const nextDay = new Date(reportDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const leads = await this.leadRepo.find({
      where: {
        createdAt: Between(reportDate, nextDay)
      },
      relations: ['operator', 'car']
    });

    const byOperator: Record<string, { name: string; total: number; closed: number }> = {};
    
    for (const lead of leads) {
      if (lead.operator) {
        const key = `op_${lead.operator.id}`;
        if (!byOperator[key]) {
          byOperator[key] = {
            name: lead.operator.firstName || lead.operator.username || 'Unknown',
            total: 0,
            closed: 0
          };
        }
        byOperator[key].total++;
        if (lead.status === 'closed') {
          byOperator[key].closed++;
        }
      }
    }

    return {
      date: reportDate,
      totalLeads: leads.length,
      byType: {
        hot: leads.filter(l => l.leadType === 'HOT').length,
        warm: leads.filter(l => l.leadType === 'WARM').length,
        cold: leads.filter(l => l.leadType === 'COLD').length
      },
      byStatus: {
        new: leads.filter(l => l.status === 'new').length,
        closed: leads.filter(l => l.status === 'closed').length,
        postponed: leads.filter(l => l.status === 'postponed').length,
        rejected: leads.filter(l => l.status === 'rejected').length
      },
      byOperator: Object.values(byOperator)
    };
  }

  // ============== LEAD NI QAYTA ISHLASH ==============
  async reopenLead(leadId: number): Promise<Lead> {
    const lead = await this.leadRepo.findOne({
      where: { id: leadId }
    });

    if (!lead) {
      throw new Error('Lead topilmadi');
    }

    lead.status = 'new';
    lead.closedAt = null;
    lead.updatedAt = new Date();

    return this.leadRepo.save(lead);
  }

  // ============== LEADLARNI TOZALASH (ESKILARINI) ==============
  async cleanOldLeads(days: number = 30): Promise<number> {
    const date = new Date();
    date.setDate(date.getDate() - days);

    const result = await this.leadRepo
      .createQueryBuilder()
      .update()
      .set({ 
        status: 'rejected',
        notes: 'Muddat o\'tgan lead',
        updatedAt: new Date()
      })
      .where('status = :status', { status: 'new' })
      .andWhere('createdAt < :date', { date })
      .execute();

    this.logger.log(`🧹 ${result.affected || 0} ta eski lead tozalandi`);
    
    return result.affected || 0;
  }

  // ============== LEAD STATISTIKASINI TOZALASH ==============
  async clearLeadStats(operatorId: number): Promise<void> {
    await this.leadRepo.update(
      { operatorId, status: 'closed' },
      { status: 'rejected', notes: 'Statistika tozalandi', updatedAt: new Date() }
    );
    this.logger.log(`🧹 Operator #${operatorId} statistikasi tozalandi`);
  }

  // ============== LEAD MA'LUMOTLARINI EKSPORT QILISH ==============
  async exportLeads(operatorId?: number): Promise<Lead[]> {
    const where = operatorId ? { operatorId } : {};
    return this.leadRepo.find({
      where,
      relations: ['car', 'insurance', 'operator'],
      order: { createdAt: 'DESC' }
    });
  }

  // ============== BUGUNGI LEADLAR SONI ==============
  async getTodayCount(): Promise<number> {
    const today = DateUtil.getToday();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return this.leadRepo.count({
      where: {
        createdAt: Between(today, tomorrow)
      }
    });
  }

  // ============== OYLIK LEADLAR SONI ==============
  async getMonthCount(): Promise<number> {
    const monthStart = DateUtil.getMonthStart();
    const monthEnd = DateUtil.getMonthEnd();

    return this.leadRepo.count({
      where: {
        createdAt: Between(monthStart, monthEnd)
      }
    });
  }

  // ============== ENG YAXSHI OPERATOR ==============
  async getTopOperator(): Promise<any> {
    const operators = await this.userRepo.find({
      where: { 
        role: 'operator', 
        isActive: true 
      },
      relations: ['leads']
    });

    const monthStart = DateUtil.getMonthStart();

    let topOperator = {
      id: 0,
      name: 'Mavjud emas',
      leads: 0,
      amount: 0
    };

    for (const operator of operators) {
      const monthLeads = operator.leads?.filter(l => 
        new Date(l.createdAt) >= monthStart && l.status === 'closed'
      ) || [];

      const totalAmount = monthLeads.reduce((sum, l) => {
        if (l.leadType === 'HOT') return sum + 7000;
        if (l.leadType === 'WARM') return sum + 5000;
        return sum + 3000;
      }, 0);

      if (totalAmount > topOperator.amount) {
        topOperator = {
          id: operator.id,
          name: operator.firstName || operator.username || 'Nomaʼlum',
          leads: monthLeads.length,
          amount: totalAmount
        };
      }
    }

    return topOperator;
  }

  // ============== LEAD STATISTIKASI (YANGILANGAN) ==============
  async getLeadAnalytics(period: 'day' | 'week' | 'month' | 'year' = 'month'): Promise<any> {
    let startDate: Date;
    const endDate = new Date();

    switch (period) {
      case 'day':
        startDate = DateUtil.getToday();
        break;
      case 'week':
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate = DateUtil.getMonthStart();
        break;
      case 'year':
        startDate = new Date(new Date().getFullYear(), 0, 1);
        break;
      default:
        startDate = DateUtil.getMonthStart();
    }

    const leads = await this.leadRepo.find({
      where: {
        createdAt: Between(startDate, endDate)
      },
      relations: ['operator']
    });

    // Agar ma'lumot bo'lmasa
    if (leads.length === 0) {
      return {
        period,
        startDate,
        endDate,
        total: 0,
        message: this.getPeriodMessage(period),
        byType: { hot: 0, warm: 0, cold: 0 },
        byStatus: { new: 0, closed: 0, postponed: 0, rejected: 0 },
        conversion: 0
      };
    }

    const dailyData: Record<string, { total: number; hot: number; warm: number; cold: number; closed: number }> = {};
    const operatorData: Record<string, number> = {};

    leads.forEach(lead => {
      const date = lead.createdAt.toISOString().split('T')[0];
      
      if (!dailyData[date]) {
        dailyData[date] = { total: 0, hot: 0, warm: 0, cold: 0, closed: 0 };
      }
      
      dailyData[date].total++;
      dailyData[date][lead.leadType.toLowerCase() as 'hot' | 'warm' | 'cold']++;
      
      if (lead.status === 'closed') {
        dailyData[date].closed++;
      }

      if (lead.operator) {
        const opName = lead.operator.firstName || lead.operator.username || 'Unknown';
        operatorData[opName] = (operatorData[opName] || 0) + 1;
      }
    });

    const closedCount = leads.filter(l => l.status === 'closed').length;
    const totalCount = leads.length;

    // Yillik statistika uchun oylik ma'lumotlarni ham qo'shamiz
    let monthlyData = null;
    if (period === 'year') {
      monthlyData = await this.getMonthlyLeadStats();
    }

    return {
      period,
      startDate,
      endDate,
      total: totalCount,
      byType: {
        hot: leads.filter(l => l.leadType === 'HOT').length,
        warm: leads.filter(l => l.leadType === 'WARM').length,
        cold: leads.filter(l => l.leadType === 'COLD').length
      },
      byStatus: {
        new: leads.filter(l => l.status === 'new').length,
        closed: closedCount,
        postponed: leads.filter(l => l.status === 'postponed').length,
        rejected: leads.filter(l => l.status === 'rejected').length
      },
      daily: dailyData,
      operators: operatorData,
      monthly: monthlyData,
      conversion: totalCount > 0 
        ? Number(((closedCount / totalCount) * 100).toFixed(1))
        : 0,
      message: null
    };
  }

  // ============== OYLIK LEAD STATISTIKASI (YILLIK UCHUN) ==============
  private async getMonthlyLeadStats(): Promise<any[]> {
    const year = new Date().getFullYear();
    const monthlyStats = [];

    for (let i = 0; i < 12; i++) {
      const monthStart = new Date(year, i, 1);
      const monthEnd = new Date(year, i + 1, 0, 23, 59, 59);

      const count = await this.leadRepo.count({
        where: {
          createdAt: Between(monthStart, monthEnd)
        }
      });

      const closedCount = await this.leadRepo.count({
        where: {
          createdAt: Between(monthStart, monthEnd),
          status: 'closed'
        }
      });

      monthlyStats.push({
        month: i + 1,
        monthName: new Date(year, i, 1).toLocaleString('uz-UZ', { month: 'long' }),
        total: count,
        closed: closedCount
      });
    }

    return monthlyStats;
  }

  // ============== PERIODGA MOS XABAR ==============
  private getPeriodMessage(period: string): string {
    const messages: Record<string, string> = {
      day: 'Bugungi kun uchun lead maʼlumotlari mavjud emas',
      week: 'Oxirgi 7 kun uchun lead maʼlumotlari mavjud emas',
      month: 'Bu oy uchun lead maʼlumotlari mavjud emas',
      year: `${new Date().getFullYear()} yil uchun lead maʼlumotlari mavjud emas`
    };
    return messages[period] || 'Maʼlumotlar mavjud emas';
  }

  // ============== LEADLARNI OPERATORLARGA TAQSIMLASH ==============
  async assignLeadsToOperators(): Promise<number> {
    const unassignedLeads = await this.leadRepo.find({
      where: {
        operatorId: null,
        status: 'new'
      }
    });

    const operators = await this.userRepo.find({
      where: { 
        role: 'operator', 
        isActive: true 
      }
    });

    if (operators.length === 0 || unassignedLeads.length === 0) {
      return 0;
    }

    let assigned = 0;
    for (let i = 0; i < unassignedLeads.length; i++) {
      const operator = operators[i % operators.length];
      unassignedLeads[i].operatorId = operator.id;
      assigned++;
    }

    await this.leadRepo.save(unassignedLeads);
    this.logger.log(`📤 ${assigned} ta lead operatorlarga taqsimlandi`);
    
    return assigned;
  }

  // ============== LEADLAR BO'YICHA UMUMIY STATISTIKA ==============
  async getGlobalStats(): Promise<any> {
    const today = DateUtil.getToday();
    const monthStart = DateUtil.getMonthStart();
    const yearStart = new Date(new Date().getFullYear(), 0, 1);

    const [todayCount, monthCount, yearCount, totalCount, byType] = await Promise.all([
      this.getTodayCount(),
      this.getMonthCount(),
      this.leadRepo.count({ where: { createdAt: Between(yearStart, new Date()) } }),
      this.leadRepo.count(),
      this.getLeadTypeStats()
    ]);

    return {
      today: todayCount,
      month: monthCount,
      year: yearCount,
      total: totalCount,
      byType
    };
  }

  // ============== LEAD TURLARI BO'YICHA STATISTIKA ==============
  private async getLeadTypeStats(): Promise<any> {
    const hot = await this.leadRepo.count({ where: { leadType: 'HOT' } });
    const warm = await this.leadRepo.count({ where: { leadType: 'WARM' } });
    const cold = await this.leadRepo.count({ where: { leadType: 'COLD' } });

    return { hot, warm, cold };
  }

  // ============== STATUS BO'YICHA LEADLAR ==============
  async getLeadsByStatus(status: string): Promise<Lead[]> {
    return this.leadRepo.find({
      where: { status },
      relations: ['car', 'insurance', 'operator'],
      order: { createdAt: 'DESC' }
    });
  }

  // ============== OPERATORNING ISH FAOLIYATI (BATAFSIL) ==============
  async getOperatorPerformance(operatorId: number, period: 'day' | 'week' | 'month' = 'month'): Promise<any> {
    let startDate: Date;
    const endDate = new Date();

    switch (period) {
      case 'day':
        startDate = DateUtil.getToday();
        break;
      case 'week':
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate = DateUtil.getMonthStart();
        break;
      default:
        startDate = DateUtil.getMonthStart();
    }

    const leads = await this.leadRepo.find({
      where: {
        operatorId,
        createdAt: Between(startDate, endDate)
      },
      relations: ['car']
    });

    const closed = leads.filter(l => l.status === 'closed');
    const revenue = closed.reduce((sum, l) => {
      if (l.leadType === 'HOT') return sum + 7000;
      if (l.leadType === 'WARM') return sum + 5000;
      return sum + 3000;
    }, 0);

    return {
      period,
      total: leads.length,
      byType: {
        hot: leads.filter(l => l.leadType === 'HOT').length,
        warm: leads.filter(l => l.leadType === 'WARM').length,
        cold: leads.filter(l => l.leadType === 'COLD').length
      },
      byStatus: {
        new: leads.filter(l => l.status === 'new').length,
        closed: closed.length,
        postponed: leads.filter(l => l.status === 'postponed').length,
        rejected: leads.filter(l => l.status === 'rejected').length
      },
      revenue,
      conversionRate: leads.length > 0 
        ? Number(((closed.length / leads.length) * 100).toFixed(1))
        : 0
    };
  }
}
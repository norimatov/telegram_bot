import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, Between } from 'typeorm';
import { CarInsurance } from '../../database/entities/insurance.entity';
import { Car } from '../../database/entities/car.entity';
import { DateUtil } from '../../common/utils/date.util';

@Injectable()
export class InsuranceService {
  constructor(
    @InjectRepository(CarInsurance) private insuranceRepo: Repository<CarInsurance>,
    @InjectRepository(Car) private carRepo: Repository<Car>,
  ) {}

  // ============== MAVJUD METODLAR ==============
  async findAll(): Promise<CarInsurance[]> {
    return this.insuranceRepo.find({
      relations: ['car', 'createdBy'],
      order: { createdAt: 'DESC' }
    });
  }

  async findOne(id: number): Promise<CarInsurance> {
    return this.insuranceRepo.findOne({
      where: { id },
      relations: ['car', 'createdBy', 'leads']
    });
  }

  async findByCar(carId: number): Promise<CarInsurance[]> {
    return this.insuranceRepo.find({
      where: { carId },
      relations: ['car'],
      order: { createdAt: 'DESC' }
    });
  }

  //! ============== AKTIV SUG'URTALAR ==============
  async getActive(): Promise<CarInsurance[]> {
    return this.insuranceRepo.find({
      where: { status: 'active' },
      relations: ['car'],
      order: { endDate: 'ASC' }
    });
  }

  //! ============== MUDDATI TUGAYDIGAN SUG'URTALAR ==============
  async getExpiring(days: number): Promise<CarInsurance[]> {
    const targetDate = DateUtil.getDateRange(days);
    
    return this.insuranceRepo.find({
      where: {
        endDate: LessThan(targetDate),
        status: 'active'
      },
      relations: ['car'],
      order: { endDate: 'ASC' }
    });
  }

  //! ============== MUDDATI O'TGAN SUG'URTALAR ==============
  async getExpired(): Promise<CarInsurance[]> {
    const today = new Date();
    
    return this.insuranceRepo.find({
      where: {
        endDate: LessThan(today),
        status: 'active'
      },
      relations: ['car'],
      order: { endDate: 'DESC' }
    });
  }

  //! ============== YANGILANGAN SUG'URTALAR ==============
  async getRenewed(): Promise<CarInsurance[]> {
    return this.insuranceRepo.find({
      where: { status: 'renewed' },
      relations: ['car'],
      order: { updatedAt: 'DESC' }
    });
  }

  //! ============== AVTOMOBIL BO'YICHA AKTIV SUG'URTA ==============
  async getActiveByCar(carId: number): Promise<CarInsurance | null> {
    return this.insuranceRepo.findOne({
      where: { 
        carId, 
        status: 'active' 
      },
      relations: ['car']
    });
  }

  //! ============== SUG'URTA STATISTIKASI ==============
  async getStats(): Promise<any> {
    const today = new Date();
    const monthStart = DateUtil.getMonthStart();
    const monthEnd = DateUtil.getMonthEnd();
    
    const [active, expiring, expired, renewed, monthly, total] = await Promise.all([
      this.insuranceRepo.count({ where: { status: 'active' } }),
      this.getExpiring(30).then(i => i.length),
      this.insuranceRepo.count({ where: { endDate: LessThan(today), status: 'active' } }),
      this.insuranceRepo.count({ where: { status: 'renewed' } }),
      this.insuranceRepo.count({ where: { createdAt: Between(monthStart, monthEnd) } }),
      this.insuranceRepo.count()
    ]);

    return {
      active,
      expiring,
      expired,
      renewed,
      monthly,
      total
    };
  }

  //! ============== SUG'URTA STATUSINI YANGILASH ==============
  async updateStatus(id: number, status: string): Promise<CarInsurance> {
    await this.insuranceRepo.update(id, { status });
    return this.findOne(id);
  }

  //! ============== BUGUNGI SUG'URTALAR ==============
  async getTodayCount(): Promise<number> {
    const today = DateUtil.getToday();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return this.insuranceRepo.count({
      where: { createdAt: Between(today, tomorrow) }
    });
  }

  //! ============== OYLIK SUG'URTALAR ==============
  async getMonthCount(): Promise<number> {
    const monthStart = DateUtil.getMonthStart();
    const monthEnd = DateUtil.getMonthEnd();
    
    return this.insuranceRepo.count({
      where: { createdAt: Between(monthStart, monthEnd) }
    });
  }
}
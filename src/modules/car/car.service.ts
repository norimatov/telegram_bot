import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThan } from 'typeorm';
import { Car } from '../../database/entities/car.entity';
import { DateUtil } from '../../common/utils/date.util';

@Injectable()
export class CarService {
  constructor(
    @InjectRepository(Car) private carRepo: Repository<Car>,
  ) {}

  // ============== MAVJUD METODLAR ==============
  async findAll(): Promise<Car[]> {
    return this.carRepo.find({ 
      relations: ['createdBy', 'insurances'],
      order: { createdAt: 'DESC' }
    });
  }

  async findOne(id: number): Promise<Car> {
    return this.carRepo.findOne({ 
      where: { id },
      relations: ['createdBy', 'insurances']
    });
  }

  async findByPlate(plateNumber: string): Promise<Car> {
    return this.carRepo.findOne({ 
      where: { plateNumber },
      relations: ['insurances']
    });
  }

  async findByUser(userId: number): Promise<Car[]> {
    return this.carRepo.find({
      where: { createdById: userId },
      relations: ['insurances'],
      order: { createdAt: 'DESC' }
    });
  }

  async getTodayCount(): Promise<number> {
    const today = DateUtil.getToday();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return this.carRepo.count({
      where: { createdAt: Between(today, tomorrow) }
    });
  }

  async getMonthCount(): Promise<number> {
    const monthStart = DateUtil.getMonthStart();
    const monthEnd = DateUtil.getMonthEnd();
    
    return this.carRepo.count({
      where: { createdAt: Between(monthStart, monthEnd) }
    });
  }

  //! ============== YANGI METODLAR ==============

  // 1. AVTOMOBILLARNI SUG'URTALARI BILAN OLISH
  async findAllWithInsurances(): Promise<Car[]> {
    return this.carRepo.find({
      relations: ['insurances'],
      order: { createdAt: 'DESC' }
    });
  }

  // 2. MUDDATI TUGAYDIGAN AVTOMOBILLAR
  async getExpiringCars(days: number): Promise<Car[]> {
    const targetDate = DateUtil.getDateRange(days);
    
    return this.carRepo
      .createQueryBuilder('car')
      .leftJoinAndSelect('car.insurances', 'insurance')
      .where('insurance.endDate <= :targetDate', { targetDate })
      .andWhere('insurance.status = :status', { status: 'active' })
      .orderBy('insurance.endDate', 'ASC')
      .getMany();
  }

  // 3. AVTOMOBIL STATISTIKASI
  async getCarStats(): Promise<any> {
    const today = DateUtil.getToday();
    const monthStart = DateUtil.getMonthStart();
    const monthEnd = DateUtil.getMonthEnd();
    
    const [total, active, expiring, expired, todayCount, monthCount] = await Promise.all([
      this.carRepo.count(),
      this.carRepo.count({ where: { insurances: { status: 'active' } } }),
      this.getExpiringCars(30).then(cars => cars.length),
      this.carRepo.count({ where: { insurances: { status: 'expired' } } }),
      this.carRepo.count({ where: { createdAt: Between(today, new Date()) } }),
      this.carRepo.count({ where: { createdAt: Between(monthStart, monthEnd) } })
    ]);
    
    return { 
      total, 
      active, 
      expiring, 
      expired, 
      today: todayCount, 
      month: monthCount 
    };
  }

  // 4. AKTIV SUG'URTALI AVTOMOBILLAR
  async getActiveInsuredCars(): Promise<Car[]> {
    return this.carRepo.find({
      where: { insurances: { status: 'active' } },
      relations: ['insurances'],
      order: { createdAt: 'DESC' }
    });
  }

  // 5. SUG'URTASI BO'LMAGAN AVTOMOBILLAR
  async getCarsWithoutInsurance(): Promise<Car[]> {
    return this.carRepo
      .createQueryBuilder('car')
      .leftJoin('car.insurances', 'insurance')
      .where('insurance.id IS NULL')
      .orWhere('insurance.status != :status', { status: 'active' })
      .getMany();
  }

  // 6. OXIRGI QO'SHILGAN AVTOMOBILLAR
  async getRecentCars(limit: number = 10): Promise<Car[]> {
    return this.carRepo.find({
      relations: ['insurances'],
      order: { createdAt: 'DESC' },
      take: limit
    });
  }

  // 7. AVTOMOBIL QIDIRISH (raqam yoki telefon bo'yicha)
  async searchCars(query: string): Promise<Car[]> {
    return this.carRepo
      .createQueryBuilder('car')
      .leftJoinAndSelect('car.insurances', 'insurance')
      .where('car.plateNumber ILIKE :query', { query: `%${query}%` })
      .orWhere('car.ownerPhone ILIKE :query', { query: `%${query}%` })
      .orWhere('car.ownerName ILIKE :query', { query: `%${query}%` })
      .orderBy('car.createdAt', 'DESC')
      .getMany();
  }
}
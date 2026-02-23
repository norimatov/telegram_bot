import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from '../../database/entities/user.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  // ============== ASOSIY METODLAR ==============
  async findAll(): Promise<User[]> {
    return this.userRepo.find({
      order: { createdAt: 'DESC' }
    });
  }

  async findOne(id: number): Promise<User> {
    return this.userRepo.findOne({ where: { id } });
  }

  async findByTelegramId(telegramId: string): Promise<User> {
    return this.userRepo.findOne({ where: { telegramId } });
  }

  async create(userData: Partial<User>): Promise<User> {
    const user = this.userRepo.create(userData);
    return this.userRepo.save(user);
  }

  async update(id: number, userData: Partial<User>): Promise<User> {
    await this.userRepo.update(id, userData);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.userRepo.update(id, { isActive: false });
  }

  // ============== ROL BILAN ISHLASH ==============
  async updateRole(id: number, role: string): Promise<User> {
    await this.userRepo.update(id, { role });
    return this.findOne(id);
  }

  async getByRole(role: string): Promise<User[]> {
    return this.userRepo.find({ 
      where: { role, isActive: true },
      order: { firstName: 'ASC' }
    });
  }

  async getCountByRole(role: string): Promise<number> {
    return this.userRepo.count({ where: { role, isActive: true } });
  }

  // ============== AKTIVLIK BILAN ISHLASH ==============
  async getActiveUsers(): Promise<User[]> {
    return this.userRepo.find({ 
      where: { isActive: true },
      order: { createdAt: 'DESC' }
    });
  }

  async getActiveUsersCount(): Promise<number> {
    return this.userRepo.count({ where: { isActive: true } });
  }

  async setUserStatus(telegramId: string, isActive: boolean): Promise<User> {
    await this.userRepo.update({ telegramId }, { isActive });
    return this.findByTelegramId(telegramId);
  }

  // ============== USERLAR RO'YXATI ==============
  async getAllUsers(): Promise<Partial<User>[]> {
    const users = await this.userRepo.find({
      select: [
        'id', 
        'telegramId', 
        'firstName', 
        'lastName',
        'username', 
        'role', 
        'isActive', 
        'phone', 
        'createdAt'
      ],
      order: { createdAt: 'DESC' }
    });
    return users;
  }

  async getRecentUsers(limit: number = 10): Promise<User[]> {
    return this.userRepo.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
      take: limit
    });
  }

  // ============== STATISTIKA ==============
  async getUserStats(): Promise<any> {
    const [total, active, registrars, operators, admins] = await Promise.all([
      this.userRepo.count(),
      this.userRepo.count({ where: { isActive: true } }),
      this.userRepo.count({ where: { role: 'registrar', isActive: true } }),
      this.userRepo.count({ where: { role: 'operator', isActive: true } }),
      this.userRepo.count({ where: { role: 'admin', isActive: true } })
    ]);

    return {
      total,
      active,
      registrars,
      operators,
      admins,
      inactive: total - active
    };
  }

  // ============== QIDIRISH ==============
  async searchUsers(query: string): Promise<User[]> {
    if (!query || query.length < 2) return [];
    
    return this.userRepo
      .createQueryBuilder('user')
      .where('user.firstName ILIKE :query', { query: `%${query}%` })
      .orWhere('user.lastName ILIKE :query', { query: `%${query}%` })
      .orWhere('user.username ILIKE :query', { query: `%${query}%` })
      .orWhere('user.phone ILIKE :query', { query: `%${query}%` })
      .orWhere('user.telegramId ILIKE :query', { query: `%${query}%` })
      .orderBy('user.createdAt', 'DESC')
      .getMany();
  }

  // ============== BIR NECHTA USER BILAN ISHLASH ==============
  async bulkDelete(userIds: number[]): Promise<number> {
    if (!userIds || userIds.length === 0) return 0;
    
    const result = await this.userRepo.update(
      { id: In(userIds) },
      { isActive: false }
    );
    return result.affected || 0;
  }

  async bulkUpdateRole(userIds: number[], newRole: string): Promise<number> {
    if (!userIds || userIds.length === 0) return 0;
    
    const result = await this.userRepo.update(
      { id: In(userIds) },
      { role: newRole }
    );
    return result.affected || 0;
  }

  async getUsersByIds(userIds: number[]): Promise<User[]> {
    if (!userIds || userIds.length === 0) return [];
    
    return this.userRepo.find({
      where: { id: In(userIds) },
      order: { firstName: 'ASC' }
    });
  }

  // ============== TELEGRAM ID BO'YICHA ==============
  async findByTelegramIds(telegramIds: string[]): Promise<User[]> {
    if (!telegramIds || telegramIds.length === 0) return [];
    
    return this.userRepo.find({
      where: { telegramId: In(telegramIds) },
      order: { firstName: 'ASC' }
    });
  }

  // ============== USER MAVJUDLIGINI TEKSHIRISH ==============
  async exists(telegramId: string): Promise<boolean> {
    const count = await this.userRepo.count({ where: { telegramId } });
    return count > 0;
  }

  // ============== USER NI AKTIVLIK HOLATINI O'ZGARTIRISH ==============
  async activateUser(telegramId: string): Promise<User> {
    return this.setUserStatus(telegramId, true);
  }

  async deactivateUser(telegramId: string): Promise<User> {
    return this.setUserStatus(telegramId, false);
  }
}
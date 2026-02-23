import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
export declare class UserService {
    private userRepo;
    constructor(userRepo: Repository<User>);
    findAll(): Promise<User[]>;
    findOne(id: number): Promise<User>;
    findByTelegramId(telegramId: string): Promise<User>;
    create(userData: Partial<User>): Promise<User>;
    update(id: number, userData: Partial<User>): Promise<User>;
    remove(id: number): Promise<void>;
    updateRole(id: number, role: string): Promise<User>;
    getByRole(role: string): Promise<User[]>;
    getCountByRole(role: string): Promise<number>;
    getActiveUsers(): Promise<User[]>;
    getActiveUsersCount(): Promise<number>;
    setUserStatus(telegramId: string, isActive: boolean): Promise<User>;
    getAllUsers(): Promise<Partial<User>[]>;
    getRecentUsers(limit?: number): Promise<User[]>;
    getUserStats(): Promise<any>;
    searchUsers(query: string): Promise<User[]>;
    bulkDelete(userIds: number[]): Promise<number>;
    bulkUpdateRole(userIds: number[], newRole: string): Promise<number>;
    getUsersByIds(userIds: number[]): Promise<User[]>;
    findByTelegramIds(telegramIds: string[]): Promise<User[]>;
    exists(telegramId: string): Promise<boolean>;
    activateUser(telegramId: string): Promise<User>;
    deactivateUser(telegramId: string): Promise<User>;
}

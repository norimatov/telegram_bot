import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { Kpi } from '../../database/entities/kpi.entity';
import { ConfigService } from '../../config/config.service';
export declare class BotService {
    private userRepo;
    private kpiRepo;
    private configService;
    constructor(userRepo: Repository<User>, kpiRepo: Repository<Kpi>, configService: ConfigService);
    findOrCreateUser(telegramUser: any): Promise<User>;
    addKpi(userId: number, amount: number, action: string, referenceId?: number): Promise<Kpi>;
    updateUserRole(telegramId: string, newRole: string): Promise<User>;
    getAllUsers(): Promise<User[]>;
    deactivateUser(telegramId: string): Promise<void>;
    activateUser(telegramId: string): Promise<void>;
    getRules(): string;
}

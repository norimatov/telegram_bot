import { Repository } from 'typeorm';
import { Car } from '../../../database/entities/car.entity';
import { CarInsurance } from '../../../database/entities/insurance.entity';
import { User } from '../../../database/entities/user.entity';
import { BotService } from '../bot.service';
import { SceneContext } from './scane-contestx.interface';
import { MainKeyboard } from '../keyboards/main.keyboard';
export declare class AddCarScene {
    private carRepo;
    private insuranceRepo;
    private userRepo;
    private botService;
    private mainKeyboard;
    private tempData;
    constructor(carRepo: Repository<Car>, insuranceRepo: Repository<CarInsurance>, userRepo: Repository<User>, botService: BotService, mainKeyboard: MainKeyboard);
    onEnter(ctx: SceneContext): Promise<void>;
    onText(ctx: SceneContext): Promise<void>;
    onDate(ctx: SceneContext): Promise<void>;
    private returnToMainMenu;
    onLeave(ctx: SceneContext): Promise<void>;
    private leaveScene;
}

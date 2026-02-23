import { Car } from './car.entity';
import { CarInsurance } from './insurance.entity';
import { User } from './user.entity';
export declare class Lead {
    id: number;
    car: Car;
    carId: number;
    insurance: CarInsurance;
    insuranceId: number;
    operator: User;
    operatorId: number;
    leadType: string;
    status: string;
    daysRemaining: number;
    notes: string;
    closedAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

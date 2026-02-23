import { User } from './user.entity';
import { CarInsurance } from './insurance.entity';
import { Lead } from './lead.entity';
export declare class Car {
    id: number;
    plateNumber: string;
    ownerPhone: string;
    ownerName: string;
    brand: string;
    model: string;
    year: number;
    createdBy: User;
    createdById: number;
    createdAt: Date;
    updatedAt: Date;
    insurances: CarInsurance[];
    leads: Lead[];
}

import { Repository } from 'typeorm';
import { CarInsurance } from '../../database/entities/insurance.entity';
import { Car } from '../../database/entities/car.entity';
export declare class InsuranceService {
    private insuranceRepo;
    private carRepo;
    constructor(insuranceRepo: Repository<CarInsurance>, carRepo: Repository<Car>);
    findAll(): Promise<CarInsurance[]>;
    findOne(id: number): Promise<CarInsurance>;
    findByCar(carId: number): Promise<CarInsurance[]>;
    getActive(): Promise<CarInsurance[]>;
    getExpiring(days: number): Promise<CarInsurance[]>;
    getExpired(): Promise<CarInsurance[]>;
    getRenewed(): Promise<CarInsurance[]>;
    getActiveByCar(carId: number): Promise<CarInsurance | null>;
    getStats(): Promise<any>;
    updateStatus(id: number, status: string): Promise<CarInsurance>;
    getTodayCount(): Promise<number>;
    getMonthCount(): Promise<number>;
}

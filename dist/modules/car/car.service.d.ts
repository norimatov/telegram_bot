import { Repository } from 'typeorm';
import { Car } from '../../database/entities/car.entity';
export declare class CarService {
    private carRepo;
    constructor(carRepo: Repository<Car>);
    findAll(): Promise<Car[]>;
    findOne(id: number): Promise<Car>;
    findByPlate(plateNumber: string): Promise<Car>;
    findByUser(userId: number): Promise<Car[]>;
    getTodayCount(): Promise<number>;
    getMonthCount(): Promise<number>;
    findAllWithInsurances(): Promise<Car[]>;
    getExpiringCars(days: number): Promise<Car[]>;
    getCarStats(): Promise<any>;
    getActiveInsuredCars(): Promise<Car[]>;
    getCarsWithoutInsurance(): Promise<Car[]>;
    getRecentCars(limit?: number): Promise<Car[]>;
    searchCars(query: string): Promise<Car[]>;
}

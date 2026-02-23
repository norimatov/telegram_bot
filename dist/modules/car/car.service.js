"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CarService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const car_entity_1 = require("../../database/entities/car.entity");
const date_util_1 = require("../../common/utils/date.util");
let CarService = class CarService {
    constructor(carRepo) {
        this.carRepo = carRepo;
    }
    async findAll() {
        return this.carRepo.find({
            relations: ['createdBy', 'insurances'],
            order: { createdAt: 'DESC' }
        });
    }
    async findOne(id) {
        return this.carRepo.findOne({
            where: { id },
            relations: ['createdBy', 'insurances']
        });
    }
    async findByPlate(plateNumber) {
        return this.carRepo.findOne({
            where: { plateNumber },
            relations: ['insurances']
        });
    }
    async findByUser(userId) {
        return this.carRepo.find({
            where: { createdById: userId },
            relations: ['insurances'],
            order: { createdAt: 'DESC' }
        });
    }
    async getTodayCount() {
        const today = date_util_1.DateUtil.getToday();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        return this.carRepo.count({
            where: { createdAt: (0, typeorm_2.Between)(today, tomorrow) }
        });
    }
    async getMonthCount() {
        const monthStart = date_util_1.DateUtil.getMonthStart();
        const monthEnd = date_util_1.DateUtil.getMonthEnd();
        return this.carRepo.count({
            where: { createdAt: (0, typeorm_2.Between)(monthStart, monthEnd) }
        });
    }
    async findAllWithInsurances() {
        return this.carRepo.find({
            relations: ['insurances'],
            order: { createdAt: 'DESC' }
        });
    }
    async getExpiringCars(days) {
        const targetDate = date_util_1.DateUtil.getDateRange(days);
        return this.carRepo
            .createQueryBuilder('car')
            .leftJoinAndSelect('car.insurances', 'insurance')
            .where('insurance.endDate <= :targetDate', { targetDate })
            .andWhere('insurance.status = :status', { status: 'active' })
            .orderBy('insurance.endDate', 'ASC')
            .getMany();
    }
    async getCarStats() {
        const today = date_util_1.DateUtil.getToday();
        const monthStart = date_util_1.DateUtil.getMonthStart();
        const monthEnd = date_util_1.DateUtil.getMonthEnd();
        const [total, active, expiring, expired, todayCount, monthCount] = await Promise.all([
            this.carRepo.count(),
            this.carRepo.count({ where: { insurances: { status: 'active' } } }),
            this.getExpiringCars(30).then(cars => cars.length),
            this.carRepo.count({ where: { insurances: { status: 'expired' } } }),
            this.carRepo.count({ where: { createdAt: (0, typeorm_2.Between)(today, new Date()) } }),
            this.carRepo.count({ where: { createdAt: (0, typeorm_2.Between)(monthStart, monthEnd) } })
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
    async getActiveInsuredCars() {
        return this.carRepo.find({
            where: { insurances: { status: 'active' } },
            relations: ['insurances'],
            order: { createdAt: 'DESC' }
        });
    }
    async getCarsWithoutInsurance() {
        return this.carRepo
            .createQueryBuilder('car')
            .leftJoin('car.insurances', 'insurance')
            .where('insurance.id IS NULL')
            .orWhere('insurance.status != :status', { status: 'active' })
            .getMany();
    }
    async getRecentCars(limit = 10) {
        return this.carRepo.find({
            relations: ['insurances'],
            order: { createdAt: 'DESC' },
            take: limit
        });
    }
    async searchCars(query) {
        return this.carRepo
            .createQueryBuilder('car')
            .leftJoinAndSelect('car.insurances', 'insurance')
            .where('car.plateNumber ILIKE :query', { query: `%${query}%` })
            .orWhere('car.ownerPhone ILIKE :query', { query: `%${query}%` })
            .orWhere('car.ownerName ILIKE :query', { query: `%${query}%` })
            .orderBy('car.createdAt', 'DESC')
            .getMany();
    }
};
exports.CarService = CarService;
exports.CarService = CarService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(car_entity_1.Car)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], CarService);
//# sourceMappingURL=car.service.js.map
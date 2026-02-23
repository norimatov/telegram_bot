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
exports.InsuranceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const insurance_entity_1 = require("../../database/entities/insurance.entity");
const car_entity_1 = require("../../database/entities/car.entity");
const date_util_1 = require("../../common/utils/date.util");
let InsuranceService = class InsuranceService {
    constructor(insuranceRepo, carRepo) {
        this.insuranceRepo = insuranceRepo;
        this.carRepo = carRepo;
    }
    async findAll() {
        return this.insuranceRepo.find({
            relations: ['car', 'createdBy'],
            order: { createdAt: 'DESC' }
        });
    }
    async findOne(id) {
        return this.insuranceRepo.findOne({
            where: { id },
            relations: ['car', 'createdBy', 'leads']
        });
    }
    async findByCar(carId) {
        return this.insuranceRepo.find({
            where: { carId },
            relations: ['car'],
            order: { createdAt: 'DESC' }
        });
    }
    async getActive() {
        return this.insuranceRepo.find({
            where: { status: 'active' },
            relations: ['car'],
            order: { endDate: 'ASC' }
        });
    }
    async getExpiring(days) {
        const targetDate = date_util_1.DateUtil.getDateRange(days);
        return this.insuranceRepo.find({
            where: {
                endDate: (0, typeorm_2.LessThan)(targetDate),
                status: 'active'
            },
            relations: ['car'],
            order: { endDate: 'ASC' }
        });
    }
    async getExpired() {
        const today = new Date();
        return this.insuranceRepo.find({
            where: {
                endDate: (0, typeorm_2.LessThan)(today),
                status: 'active'
            },
            relations: ['car'],
            order: { endDate: 'DESC' }
        });
    }
    async getRenewed() {
        return this.insuranceRepo.find({
            where: { status: 'renewed' },
            relations: ['car'],
            order: { updatedAt: 'DESC' }
        });
    }
    async getActiveByCar(carId) {
        return this.insuranceRepo.findOne({
            where: {
                carId,
                status: 'active'
            },
            relations: ['car']
        });
    }
    async getStats() {
        const today = new Date();
        const monthStart = date_util_1.DateUtil.getMonthStart();
        const monthEnd = date_util_1.DateUtil.getMonthEnd();
        const [active, expiring, expired, renewed, monthly, total] = await Promise.all([
            this.insuranceRepo.count({ where: { status: 'active' } }),
            this.getExpiring(30).then(i => i.length),
            this.insuranceRepo.count({ where: { endDate: (0, typeorm_2.LessThan)(today), status: 'active' } }),
            this.insuranceRepo.count({ where: { status: 'renewed' } }),
            this.insuranceRepo.count({ where: { createdAt: (0, typeorm_2.Between)(monthStart, monthEnd) } }),
            this.insuranceRepo.count()
        ]);
        return {
            active,
            expiring,
            expired,
            renewed,
            monthly,
            total
        };
    }
    async updateStatus(id, status) {
        await this.insuranceRepo.update(id, { status });
        return this.findOne(id);
    }
    async getTodayCount() {
        const today = date_util_1.DateUtil.getToday();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        return this.insuranceRepo.count({
            where: { createdAt: (0, typeorm_2.Between)(today, tomorrow) }
        });
    }
    async getMonthCount() {
        const monthStart = date_util_1.DateUtil.getMonthStart();
        const monthEnd = date_util_1.DateUtil.getMonthEnd();
        return this.insuranceRepo.count({
            where: { createdAt: (0, typeorm_2.Between)(monthStart, monthEnd) }
        });
    }
};
exports.InsuranceService = InsuranceService;
exports.InsuranceService = InsuranceService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(insurance_entity_1.CarInsurance)),
    __param(1, (0, typeorm_1.InjectRepository)(car_entity_1.Car)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], InsuranceService);
//# sourceMappingURL=insurance.service.js.map
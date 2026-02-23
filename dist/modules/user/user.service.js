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
exports.UserService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_entity_1 = require("../../database/entities/user.entity");
let UserService = class UserService {
    constructor(userRepo) {
        this.userRepo = userRepo;
    }
    async findAll() {
        return this.userRepo.find({
            order: { createdAt: 'DESC' }
        });
    }
    async findOne(id) {
        return this.userRepo.findOne({ where: { id } });
    }
    async findByTelegramId(telegramId) {
        return this.userRepo.findOne({ where: { telegramId } });
    }
    async create(userData) {
        const user = this.userRepo.create(userData);
        return this.userRepo.save(user);
    }
    async update(id, userData) {
        await this.userRepo.update(id, userData);
        return this.findOne(id);
    }
    async remove(id) {
        await this.userRepo.update(id, { isActive: false });
    }
    async updateRole(id, role) {
        await this.userRepo.update(id, { role });
        return this.findOne(id);
    }
    async getByRole(role) {
        return this.userRepo.find({
            where: { role, isActive: true },
            order: { firstName: 'ASC' }
        });
    }
    async getCountByRole(role) {
        return this.userRepo.count({ where: { role, isActive: true } });
    }
    async getActiveUsers() {
        return this.userRepo.find({
            where: { isActive: true },
            order: { createdAt: 'DESC' }
        });
    }
    async getActiveUsersCount() {
        return this.userRepo.count({ where: { isActive: true } });
    }
    async setUserStatus(telegramId, isActive) {
        await this.userRepo.update({ telegramId }, { isActive });
        return this.findByTelegramId(telegramId);
    }
    async getAllUsers() {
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
    async getRecentUsers(limit = 10) {
        return this.userRepo.find({
            where: { isActive: true },
            order: { createdAt: 'DESC' },
            take: limit
        });
    }
    async getUserStats() {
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
    async searchUsers(query) {
        if (!query || query.length < 2)
            return [];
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
    async bulkDelete(userIds) {
        if (!userIds || userIds.length === 0)
            return 0;
        const result = await this.userRepo.update({ id: (0, typeorm_2.In)(userIds) }, { isActive: false });
        return result.affected || 0;
    }
    async bulkUpdateRole(userIds, newRole) {
        if (!userIds || userIds.length === 0)
            return 0;
        const result = await this.userRepo.update({ id: (0, typeorm_2.In)(userIds) }, { role: newRole });
        return result.affected || 0;
    }
    async getUsersByIds(userIds) {
        if (!userIds || userIds.length === 0)
            return [];
        return this.userRepo.find({
            where: { id: (0, typeorm_2.In)(userIds) },
            order: { firstName: 'ASC' }
        });
    }
    async findByTelegramIds(telegramIds) {
        if (!telegramIds || telegramIds.length === 0)
            return [];
        return this.userRepo.find({
            where: { telegramId: (0, typeorm_2.In)(telegramIds) },
            order: { firstName: 'ASC' }
        });
    }
    async exists(telegramId) {
        const count = await this.userRepo.count({ where: { telegramId } });
        return count > 0;
    }
    async activateUser(telegramId) {
        return this.setUserStatus(telegramId, true);
    }
    async deactivateUser(telegramId) {
        return this.setUserStatus(telegramId, false);
    }
};
exports.UserService = UserService;
exports.UserService = UserService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], UserService);
//# sourceMappingURL=user.service.js.map
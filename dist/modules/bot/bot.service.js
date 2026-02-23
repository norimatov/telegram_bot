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
exports.BotService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_entity_1 = require("../../database/entities/user.entity");
const kpi_entity_1 = require("../../database/entities/kpi.entity");
const config_service_1 = require("../../config/config.service");
let BotService = class BotService {
    constructor(userRepo, kpiRepo, configService) {
        this.userRepo = userRepo;
        this.kpiRepo = kpiRepo;
        this.configService = configService;
    }
    async findOrCreateUser(telegramUser) {
        const telegramId = String(telegramUser.id);
        console.log('👤 Telegram ID:', telegramId);
        let user = await this.userRepo.findOne({
            where: { telegramId }
        });
        if (!user) {
            const adminIds = this.configService.adminIds.map(id => String(id));
            console.log('📋 Admin IDs (string):', adminIds);
            console.log('🔍 Is admin?', adminIds.includes(telegramId));
            const role = adminIds.includes(telegramId) ? 'admin' : 'registrar';
            console.log('🎯 Assigned role:', role);
            const newUser = new user_entity_1.User();
            newUser.telegramId = telegramId;
            newUser.username = telegramUser.username;
            newUser.firstName = telegramUser.first_name;
            newUser.lastName = telegramUser.last_name;
            newUser.role = role;
            newUser.isActive = true;
            user = await this.userRepo.save(newUser);
            console.log('✅ Yangi user yaratildi:', user);
        }
        else {
            console.log('👤 Mavjud user:', {
                id: user.id,
                telegramId: user.telegramId,
                role: user.role,
                firstName: user.firstName
            });
        }
        return user;
    }
    async addKpi(userId, amount, action, referenceId) {
        const kpi = new kpi_entity_1.Kpi();
        kpi.userId = userId;
        kpi.actionType = action;
        kpi.points = 1;
        kpi.amount = amount;
        kpi.referenceId = referenceId;
        kpi.referenceType = action;
        return this.kpiRepo.save(kpi);
    }
    async updateUserRole(telegramId, newRole) {
        const user = await this.userRepo.findOne({
            where: { telegramId }
        });
        if (!user) {
            throw new Error('User topilmadi');
        }
        user.role = newRole;
        return this.userRepo.save(user);
    }
    async getAllUsers() {
        return this.userRepo.find({
            select: ['id', 'telegramId', 'firstName', 'username', 'role', 'isActive']
        });
    }
    async deactivateUser(telegramId) {
        await this.userRepo.update({ telegramId }, { isActive: false });
    }
    async activateUser(telegramId) {
        await this.userRepo.update({ telegramId }, { isActive: true });
    }
    getRules() {
        return '📋 QOIDALAR:\n\n' +
            '1️⃣ Avtomobil raqami: 01A123BB\n' +
            '2️⃣ Telefon raqami: 998901234567\n' +
            '3️⃣ Sug\'urta muddati: Kalendardan tanlanadi\n' +
            '4️⃣ 1 ta avtomobil = 2500 so\'m\n' +
            '5️⃣ Takroriy raqam qo\'shilmaydi\n\n' +
            '👑 Admin bo\'lish uchun @admin ga murojaat qiling';
    }
};
exports.BotService = BotService;
exports.BotService = BotService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(kpi_entity_1.Kpi)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        config_service_1.ConfigService])
], BotService);
//# sourceMappingURL=bot.service.js.map
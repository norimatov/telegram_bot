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
exports.AddCarScene = void 0;
const common_1 = require("@nestjs/common");
const nestjs_telegraf_1 = require("nestjs-telegraf");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const car_entity_1 = require("../../../database/entities/car.entity");
const insurance_entity_1 = require("../../../database/entities/insurance.entity");
const user_entity_1 = require("../../../database/entities/user.entity");
const bot_service_1 = require("../bot.service");
const phone_util_1 = require("../../../common/utils/phone.util");
const kpi_constants_1 = require("../../../common/constants/kpi.constants");
const bot_constants_1 = require("../../../common/constants/bot.constants");
const telegraf_1 = require("telegraf");
const main_keyboard_1 = require("../keyboards/main.keyboard");
let AddCarScene = class AddCarScene {
    constructor(carRepo, insuranceRepo, userRepo, botService, mainKeyboard) {
        this.carRepo = carRepo;
        this.insuranceRepo = insuranceRepo;
        this.userRepo = userRepo;
        this.botService = botService;
        this.mainKeyboard = mainKeyboard;
        this.tempData = new Map();
    }
    async onEnter(ctx) {
        const userId = ctx.from?.id;
        if (!userId) {
            await ctx.reply('❌ Foydalanuvchi topilmadi!');
            await this.returnToMainMenu(ctx);
            return;
        }
        this.tempData.set(userId, { step: 1 });
        await ctx.reply('1️⃣ Avtomobil raqamini kiriting:\nMasalan: 01A123BB', telegraf_1.Markup.keyboard([['❌ Bekor qilish']]).resize());
    }
    async onText(ctx) {
        const userId = ctx.from?.id;
        if (!userId)
            return;
        const data = this.tempData.get(userId);
        if (!data) {
            await ctx.reply('❌ Xatolik yuz berdi. Qaytadan boshlang.');
            await this.returnToMainMenu(ctx);
            return;
        }
        const text = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
        if (text === '❌ Bekor qilish') {
            await ctx.reply('❌ Amal bekor qilindi');
            await this.returnToMainMenu(ctx);
            return;
        }
        try {
            if (data.step === 1) {
                if (!/^[0-9]{2}[A-Z]{1}[0-9]{3}[A-Z]{2}$/i.test(text.trim())) {
                    await ctx.reply('❌ Noto\'g\'ri format!\nTo\'g\'ri: 01A123BB');
                    return;
                }
                const existing = await this.carRepo.findOne({
                    where: { plateNumber: text.trim().toUpperCase() }
                });
                if (existing) {
                    await ctx.reply('❌ Bu raqam avval qo\'shilgan!');
                    return;
                }
                data.plate = text.trim().toUpperCase();
                data.step = 2;
                this.tempData.set(userId, data);
                await ctx.reply('2️⃣ Telefon raqamini kiriting:\nMasalan: 998901234567', telegraf_1.Markup.keyboard([['❌ Bekor qilish']]).resize());
            }
            else if (data.step === 2) {
                if (!phone_util_1.PhoneUtil.validate(text.trim())) {
                    await ctx.reply('❌ Noto\'g\'ri telefon raqami!\nTo\'g\'ri: 998901234567');
                    return;
                }
                data.phone = text.trim();
                data.step = 3;
                this.tempData.set(userId, data);
                const buttons = [];
                const today = new Date();
                for (let i = 1; i <= 5; i++) {
                    const date = new Date(today);
                    date.setDate(today.getDate() + (i * 30));
                    buttons.push([{
                            text: date.toLocaleDateString('uz-UZ'),
                            callback_data: `date_${date.toISOString().split('T')[0]}`
                        }]);
                }
                await ctx.reply('3️⃣ Sug\'urta tugash sanasini tanlang:', {
                    reply_markup: {
                        inline_keyboard: buttons
                    }
                });
            }
        }
        catch (error) {
            console.error('Add car scene error:', error);
            await ctx.reply('❌ Xatolik yuz berdi. Qaytadan urinib ko\'ring.');
        }
    }
    async onDate(ctx) {
        const userId = ctx.from?.id;
        if (!userId) {
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
            return;
        }
        const data = this.tempData.get(userId);
        if (!data || data.step !== 3) {
            await ctx.answerCbQuery('❌ Xatolik yuz berdi. Qaytadan boshlang.');
            await this.returnToMainMenu(ctx);
            return;
        }
        try {
            await ctx.answerCbQuery('⏳ Saqlanmoqda...');
            const dateStr = ctx.callbackQuery['data'].replace('date_', '');
            const endDate = new Date(dateStr);
            const now = new Date();
            if (isNaN(endDate.getTime())) {
                await ctx.reply('❌ Noto\'g\'ri sana formati!');
                return;
            }
            const user = await this.userRepo.findOne({
                where: { telegramId: String(userId) }
            });
            if (!user) {
                await ctx.reply('❌ Foydalanuvchi topilmadi!');
                await this.returnToMainMenu(ctx);
                return;
            }
            const car = new car_entity_1.Car();
            car.plateNumber = data.plate;
            car.ownerPhone = data.phone;
            car.createdById = user.id;
            const savedCar = await this.carRepo.save(car);
            const insurance = new insurance_entity_1.CarInsurance();
            insurance.carId = savedCar.id;
            insurance.startDate = now;
            insurance.endDate = endDate;
            insurance.createdById = user.id;
            insurance.status = 'active';
            await this.insuranceRepo.save(insurance);
            await this.botService.addKpi(user.id, kpi_constants_1.KPI.registrar.perCar, 'addCar', savedCar.id);
            const message = '✅ <b>AVTOMOBIL MUVOFFAQIYATLI QO\'SHILDI!</b>\n\n' +
                `🚗 <b>Avtomobil raqami:</b> ${data.plate}\n` +
                `📞 <b>Telefon raqam:</b> ${phone_util_1.PhoneUtil.display(data.phone)}\n` +
                `📅 <b>Sug'urta tugash sanasi:</b> ${endDate.toLocaleDateString('uz-UZ')}\n` +
                `⏱️ <b>Qo'shilgan vaqt:</b> ${now.toLocaleTimeString('uz-UZ')}\n` +
                `📆 <b>Sana:</b> ${now.toLocaleDateString('uz-UZ')}\n\n` +
                `💰 <b>KPI:</b> +${kpi_constants_1.KPI.registrar.perCar.toLocaleString()} so'm`;
            await ctx.replyWithHTML(message);
            this.tempData.delete(userId);
            await this.returnToMainMenu(ctx);
        }
        catch (error) {
            console.error('Save car error:', error);
            await ctx.reply('❌ Saqlashda xatolik yuz berdi!');
            await this.returnToMainMenu(ctx);
        }
    }
    async returnToMainMenu(ctx) {
        try {
            const user = await this.botService.findOrCreateUser(ctx.from);
            await ctx.reply('🏠 Asosiy menyu', this.mainKeyboard.getMainKeyboard(user.role));
            await this.leaveScene(ctx);
        }
        catch (error) {
            console.error('Return to main menu error:', error);
            await this.leaveScene(ctx);
        }
    }
    async onLeave(ctx) {
        const userId = ctx.from?.id;
        if (userId) {
            this.tempData.delete(userId);
        }
    }
    async leaveScene(ctx) {
        try {
            if (ctx.scene && typeof ctx.scene.leave === 'function') {
                await ctx.scene.leave();
            }
        }
        catch (error) {
            console.error('Scene leave error:', error);
        }
    }
};
exports.AddCarScene = AddCarScene;
__decorate([
    (0, nestjs_telegraf_1.SceneEnter)(),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AddCarScene.prototype, "onEnter", null);
__decorate([
    (0, nestjs_telegraf_1.On)('text'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AddCarScene.prototype, "onText", null);
__decorate([
    (0, nestjs_telegraf_1.Action)(/^date_.+/),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AddCarScene.prototype, "onDate", null);
__decorate([
    (0, nestjs_telegraf_1.SceneLeave)(),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AddCarScene.prototype, "onLeave", null);
exports.AddCarScene = AddCarScene = __decorate([
    (0, nestjs_telegraf_1.Scene)(bot_constants_1.SCENES.addCar),
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(car_entity_1.Car)),
    __param(1, (0, typeorm_1.InjectRepository)(insurance_entity_1.CarInsurance)),
    __param(2, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        bot_service_1.BotService,
        main_keyboard_1.MainKeyboard])
], AddCarScene);
//# sourceMappingURL=add-car.scene.js.map
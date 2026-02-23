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
exports.BotUpdate = void 0;
const common_1 = require("@nestjs/common");
const nestjs_telegraf_1 = require("nestjs-telegraf");
const bot_service_1 = require("./bot.service");
const main_keyboard_1 = require("./keyboards/main.keyboard");
const admin_keyboard_1 = require("./keyboards/admin.keyboard");
const operator_keyboard_1 = require("./keyboards/operator.keyboard");
const registrar_guard_1 = require("./guards/registrar.guard");
const admin_guard_1 = require("./guards/admin.guard");
const operator_guard_1 = require("./guards/operator.guard");
const bot_constants_1 = require("../../common/constants/bot.constants");
const lead_service_1 = require("../lead/lead.service");
const user_service_1 = require("../user/user.service");
const car_service_1 = require("../car/car.service");
const kpi_service_1 = require("../kpi/kpi.service");
const insurance_service_1 = require("../insurance/insurance.service");
const telegraf_1 = require("telegraf");
const date_util_1 = require("../../common/utils/date.util");
let BotUpdate = class BotUpdate {
    constructor(botService, mainKeyboard, adminKeyboard, operatorKeyboard, leadService, userService, carService, kpiService, insuranceService) {
        this.botService = botService;
        this.mainKeyboard = mainKeyboard;
        this.adminKeyboard = adminKeyboard;
        this.operatorKeyboard = operatorKeyboard;
        this.leadService = leadService;
        this.userService = userService;
        this.carService = carService;
        this.kpiService = kpiService;
        this.insuranceService = insuranceService;
    }
    async onStart(ctx) {
        try {
            const user = await this.botService.findOrCreateUser(ctx.from);
            ctx.session = { currentMenu: 'main' };
            let welcomeMessage = `👋 Xush kelibsiz, ${ctx.from.first_name}!\n\n`;
            if (user.role === 'admin') {
                welcomeMessage += '👑 Siz admin sifatida tizimga kirdingiz.\nBarcha maʼlumotlarni boshqarishingiz mumkin.';
            }
            else if (user.role === 'operator') {
                welcomeMessage += '🎮 Siz operator sifatida tizimga kirdingiz.\nLeadlar bilan ishlashingiz mumkin.';
            }
            else {
                welcomeMessage += '📋 Siz registrar sifatida tizimga kirdingiz.\nAvtomobil qoʻshishingiz mumkin.';
            }
            await ctx.replyWithHTML(welcomeMessage, this.mainKeyboard.getMainKeyboard(user.role));
        }
        catch (error) {
            console.error('Start xatosi:', error);
            await ctx.reply('❌ Xatolik yuz berdi. Iltimos qaytadan urinib koʻring.');
        }
    }
    async onAddCar(ctx) {
        try {
            console.log('🚗 Avtomobil qoʻshish bosildi');
            if (!ctx.scene) {
                await ctx.reply('❌ Scene tizimi ishlamayapti. Administratorga murojaat qiling.');
                return;
            }
            await ctx.scene.enter(bot_constants_1.SCENES.addCar);
        }
        catch (error) {
            console.error('AddCar xatosi:', error);
            await ctx.reply('❌ Avtomobil qoʻshishda xatolik yuz berdi.');
        }
    }
    async onMyStats(ctx) {
        try {
            const user = await this.botService.findOrCreateUser(ctx.from);
            const todayStats = await this.kpiService.getTodayStats(user.id);
            const monthStats = await this.kpiService.getMonthStats(user.id);
            await ctx.replyWithHTML(`🏠 <b>MENING NATIJAM</b>\n\n` +
                `📅 <b>BUGUN:</b> ${todayStats.count} ta | ${todayStats.total.toLocaleString()} soʻm\n` +
                `📆 <b>BU OY:</b> ${monthStats.count} ta | ${monthStats.total.toLocaleString()} soʻm`);
        }
        catch (error) {
            console.error('MyStats xatosi:', error);
            await ctx.reply('❌ Statistikani koʻrishda xatolik yuz berdi.');
        }
    }
    async onRules(ctx) {
        try {
            await ctx.replyWithHTML(this.botService.getRules());
        }
        catch (error) {
            console.error('Rules xatosi:', error);
            await ctx.reply('❌ Qoidalarni koʻrishda xatolik yuz berdi.');
        }
    }
    async onHelp(ctx) {
        try {
            await ctx.replyWithHTML('📞 <b>YORDAM</b>\n\n' +
                '❓ Savol yoki muammo boʻlsa, administratorga murojaat qiling:\n' +
                '👤 Admin: @admin\n' +
                '⏰ Ish vaqti: 09:00 - 18:00');
        }
        catch (error) {
            console.error('Help xatosi:', error);
            await ctx.reply('❌ Yordamni koʻrishda xatolik yuz berdi.');
        }
    }
    async onLeads(ctx) {
        try {
            const user = await this.botService.findOrCreateUser(ctx.from);
            ctx.session.currentMenu = 'operator_leads';
            const hotCount = await this.leadService.getHotLeadsCount(user.id);
            const warmCount = await this.leadService.getWarmLeadsCount(user.id);
            const coldCount = await this.leadService.getColdLeadsCount(user.id);
            await ctx.replyWithHTML(`📋 <b>LEADLAR PANELI</b>\n\n` +
                `🔥 HOT: ${hotCount} ta\n` +
                `🌤 WARM: ${warmCount} ta\n` +
                `❄️ COLD: ${coldCount} ta\n\n` +
                `Quyidagi boʻlimlardan birini tanlang:`, this.operatorKeyboard.getLeadsMenuKeyboard());
        }
        catch (error) {
            console.error('Leads xatosi:', error);
            await ctx.reply('❌ Leadlarni koʻrishda xatolik yuz berdi.');
        }
    }
    async onHotLeads(ctx) {
        try {
            const user = await this.botService.findOrCreateUser(ctx.from);
            const hotLeads = await this.leadService.getHotLeads(user.id);
            if (hotLeads.length === 0) {
                await ctx.reply('🔥 HOT leadlar mavjud emas.');
                return;
            }
            let message = '🔥 <b>HOT LEADLAR</b> (10 kundan kam)\n\n';
            for (const lead of hotLeads) {
                message += `🚗 <b>${lead.car?.plateNumber || 'Nomaʼlum'}</b>\n`;
                message += `📞 ${lead.car?.ownerPhone || 'Nomaʼlum'}\n`;
                message += `⏳ ${lead.daysRemaining} kun qoldi\n─────────────────\n\n`;
            }
            await ctx.replyWithHTML(message);
            for (const lead of hotLeads.slice(0, 5)) {
                await ctx.reply(`🚗 ${lead.car?.plateNumber} uchun amal:`, this.operatorKeyboard.getLeadStatusKeyboard(lead.id));
            }
        }
        catch (error) {
            console.error('HotLeads xatosi:', error);
            await ctx.reply('❌ Hot leadlarni koʻrishda xatolik yuz berdi.');
        }
    }
    async onWarmLeads(ctx) {
        try {
            const user = await this.botService.findOrCreateUser(ctx.from);
            const warmLeads = await this.leadService.getWarmLeads(user.id);
            if (warmLeads.length === 0) {
                await ctx.reply('🌤 WARM leadlar mavjud emas.');
                return;
            }
            let message = '🌤 <b>WARM LEADLAR</b> (11-30 kun)\n\n';
            for (const lead of warmLeads) {
                message += `🚗 <b>${lead.car?.plateNumber || 'Nomaʼlum'}</b>\n📞 ${lead.car?.ownerPhone || 'Nomaʼlum'}\n⏳ ${lead.daysRemaining} kun qoldi\n─────────────────\n\n`;
            }
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('WarmLeads xatosi:', error);
            await ctx.reply('❌ Warm leadlarni koʻrishda xatolik yuz berdi.');
        }
    }
    async onColdLeads(ctx) {
        try {
            const user = await this.botService.findOrCreateUser(ctx.from);
            const coldLeads = await this.leadService.getColdLeads(user.id);
            if (coldLeads.length === 0) {
                await ctx.reply('❄️ COLD leadlar mavjud emas.');
                return;
            }
            let message = '❄️ <b>COLD LEADLAR</b> (30+ kun)\n\n';
            for (const lead of coldLeads) {
                message += `🚗 <b>${lead.car?.plateNumber || 'Nomaʼlum'}</b>\n📞 ${lead.car?.ownerPhone || 'Nomaʼlum'}\n⏳ ${lead.daysRemaining} kun qoldi\n─────────────────\n\n`;
            }
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('ColdLeads xatosi:', error);
            await ctx.reply('❌ Cold leadlarni koʻrishda xatolik yuz berdi.');
        }
    }
    async onClosedLeads(ctx) {
        try {
            const user = await this.botService.findOrCreateUser(ctx.from);
            const stats = await this.leadService.getOperatorStats(user.id);
            await ctx.replyWithHTML(`✅ <b>YOPILGAN LEADLAR</b>\n\n` +
                `📊 BUGUN: ${stats.today.closed} ta\n` +
                `📊 BU OY: ${stats.month.closed} ta\n` +
                `📊 JAMI: ${stats.total.closed} ta\n\n` +
                `📈 Konversiya: ${stats.performance.conversionRate}%`);
        }
        catch (error) {
            console.error('ClosedLeads xatosi:', error);
            await ctx.reply('❌ Yopilgan leadlarni koʻrishda xatolik yuz berdi.');
        }
    }
    async onOperatorStats(ctx) {
        try {
            const user = await this.botService.findOrCreateUser(ctx.from);
            const stats = await this.leadService.getOperatorStats(user.id);
            await ctx.replyWithHTML(`📊 <b>SHAXSIY STATISTIKA</b>\n\n` +
                `📋 JAMI: HOT ${stats.total.hot}, WARM ${stats.total.warm}, COLD ${stats.total.cold}\n` +
                `📅 BUGUN: ${stats.today.closed} ta yopilgan\n` +
                `📆 BU OY: ${stats.month.closed} ta yopilgan\n` +
                `📈 Konversiya: ${stats.performance.conversionRate}%`);
        }
        catch (error) {
            console.error('OperatorStats xatosi:', error);
            await ctx.reply('❌ Statistikani koʻrishda xatolik yuz berdi.');
        }
    }
    async onAdminPanel(ctx) {
        try {
            ctx.session.currentMenu = 'admin';
            await ctx.replyWithHTML('👑 <b>ADMIN PANEL</b>\n\nQuyidagi boʻlimlardan birini tanlang:', this.adminKeyboard.getAdminMainKeyboard());
        }
        catch (error) {
            console.error('Admin panel xatosi:', error);
            await ctx.reply('❌ Admin panelni ochishda xatolik yuz berdi.');
        }
    }
    async onStats(ctx) {
        try {
            ctx.session.currentMenu = 'stats';
            await ctx.replyWithHTML('📊 <b>STATISTIKA BOʻLIMI</b>\n\nTanlang:', this.adminKeyboard.getStatsKeyboard());
        }
        catch (error) {
            console.error('Stats xatosi:', error);
            await ctx.reply('❌ Statistika boʻlimini ochishda xatolik yuz berdi.');
        }
    }
    async onTodayStats(ctx) {
        try {
            const users = await this.userService.getActiveUsersCount();
            const cars = await this.carService.getTodayCount();
            const leads = await this.leadService.getTodayCount();
            const kpi = await this.kpiService.getTodayTotal();
            await ctx.replyWithHTML(`📊 <b>BUGUNGI STATISTIKA</b>\n\n` +
                `👥 Faol userlar: ${users} ta\n` +
                `🚗 Avtomobillar: ${cars} ta\n` +
                `📋 Leadlar: ${leads} ta\n` +
                `💰 KPI: ${kpi.toLocaleString()} soʻm`);
        }
        catch (error) {
            console.error('TodayStats xatosi:', error);
            await ctx.reply('❌ Bugungi statistikani koʻrishda xatolik yuz berdi.');
        }
    }
    async onMonthStats(ctx) {
        try {
            const cars = await this.carService.getMonthCount();
            const leads = await this.leadService.getMonthCount();
            const kpi = await this.kpiService.getMonthTotal();
            const top = await this.leadService.getTopOperator();
            await ctx.replyWithHTML(`📆 <b>OYLIK STATISTIKA</b>\n\n` +
                `🚗 Avtomobillar: ${cars} ta\n` +
                `📋 Leadlar: ${leads} ta\n` +
                `💰 Jami KPI: ${kpi.toLocaleString()} soʻm\n\n` +
                `🏆 <b>ENG YAXSHI OPERATOR</b>\n` +
                `👤 ${top.name}\n` +
                `📊 ${top.leads} ta lead, ${top.amount.toLocaleString()} soʻm`);
        }
        catch (error) {
            console.error('MonthStats xatosi:', error);
            await ctx.reply('❌ Oylik statistikani koʻrishda xatolik yuz berdi.');
        }
    }
    async onYearStats(ctx) {
        try {
            const yearStats = await this.kpiService.getYearStats();
            let message = '📈 <b>YILLIK STATISTIKA</b>\n\n';
            if (yearStats.total > 0) {
                message += `📊 Jami KPI: ${yearStats.amount.toLocaleString()} soʻm\n`;
                message += `📋 Registrar: ${yearStats.byType.registrar} ta\n`;
                message += `🎮 Operator: ${yearStats.byType.operator} ta\n\n`;
                message += '<b>Oylar boʻyicha:</b>\n';
                yearStats.monthly.forEach((m) => {
                    if (m.count > 0) {
                        message += `   ${m.monthName}: ${m.count} ta (${m.amount.toLocaleString()} soʻm)\n`;
                    }
                });
            }
            else {
                message += yearStats.message || 'Yillik maʼlumotlar mavjud emas';
            }
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('YearStats xatosi:', error);
            await ctx.reply('❌ Yillik statistikani koʻrishda xatolik yuz berdi.');
        }
    }
    async onRating(ctx) {
        try {
            const operatorRating = await this.leadService.getOperatorsRating();
            const registratorRating = await this.kpiService.getUserRating?.() || [];
            if ((!operatorRating || operatorRating.length === 0) &&
                (!registratorRating || registratorRating.length === 0)) {
                await ctx.reply('🏆 Reyting maʼlumotlari mavjud emas.');
                return;
            }
            let message = '🏆 <b>XODIMLAR REYTINGI</b>\n\n';
            if (operatorRating && operatorRating.length > 0) {
                message += '<b>🎮 OPERATORLAR:</b>\n';
                operatorRating.slice(0, 5).forEach((r, i) => {
                    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
                    message += `${medal} <b>${r.name || 'Nomaʼlum'}</b>\n`;
                    message += `   📊 ${r.closedLeads || 0} ta lead | 💰 ${(r.totalEarned || 0).toLocaleString()} soʻm\n`;
                    if (r.conversionRate)
                        message += `   📈 Konversiya: ${r.conversionRate}%\n`;
                });
                message += '\n';
            }
            if (registratorRating && registratorRating.length > 0) {
                message += '<b>📋 REGISTRATORLAR:</b>\n';
                registratorRating.slice(0, 5).forEach((r, i) => {
                    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
                    message += `${medal} <b>${r.name || 'Nomaʼlum'}</b>\n`;
                    message += `   🚗 ${r.carsAdded || 0} ta avtomobil | 💰 ${(r.totalEarned || 0).toLocaleString()} soʻm\n`;
                });
            }
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('Rating xatosi:', error);
            await ctx.reply('❌ Reytingni koʻrishda xatolik yuz berdi.');
        }
    }
    async onLeadStats(ctx) {
        try {
            const [daily, weekly, monthly, yearly] = await Promise.all([
                this.leadService.getLeadAnalytics('day').catch(() => null),
                this.leadService.getLeadAnalytics('week').catch(() => null),
                this.leadService.getLeadAnalytics('month').catch(() => null),
                this.leadService.getLeadAnalytics('year').catch(() => null)
            ]);
            let message = '📊 <b>LEAD STATISTIKASI</b>\n\n';
            message += '<b>📅 KUNLIK:</b>\n';
            if (daily && daily.total > 0) {
                message += `   Jami: ${daily.total} ta\n`;
                message += `   🔥 HOT: ${daily.byType?.hot || 0} ta\n`;
                message += `   🌤 WARM: ${daily.byType?.warm || 0} ta\n`;
                message += `   ❄️ COLD: ${daily.byType?.cold || 0} ta\n`;
                message += `   ✅ Yopilgan: ${daily.byStatus?.closed || 0} ta\n`;
                message += `   📈 Konversiya: ${daily.conversion || 0}%\n`;
            }
            else {
                message += `   ${daily?.message || 'Bugungi kun uchun lead maʼlumotlari mavjud emas'}\n`;
            }
            message += '\n';
            message += '<b>📆 HAFTALIK:</b>\n';
            if (weekly && weekly.total > 0) {
                message += `   Jami: ${weekly.total} ta\n`;
                message += `   ✅ Yopilgan: ${weekly.byStatus?.closed || 0} ta\n`;
            }
            else {
                message += `   ${weekly?.message || 'Oxirgi 7 kun uchun lead maʼlumotlari mavjud emas'}\n`;
            }
            message += '\n';
            message += '<b>📊 OYLIK:</b>\n';
            if (monthly && monthly.total > 0) {
                message += `   Jami: ${monthly.total} ta\n`;
                message += `   🔥 HOT: ${monthly.byType?.hot || 0} ta\n`;
                message += `   🌤 WARM: ${monthly.byType?.warm || 0} ta\n`;
                message += `   ❄️ COLD: ${monthly.byType?.cold || 0} ta\n`;
                message += `   ✅ Yopilgan: ${monthly.byStatus?.closed || 0} ta\n`;
                message += `   📈 Konversiya: ${monthly.conversion || 0}%\n`;
            }
            else {
                message += `   ${monthly?.message || 'Bu oy uchun lead maʼlumotlari mavjud emas'}\n`;
            }
            message += '\n';
            message += '<b>📈 YILLIK:</b>\n';
            if (yearly && yearly.total > 0) {
                message += `   Jami: ${yearly.total} ta\n`;
                message += `   🔥 HOT: ${yearly.byType?.hot || 0} ta\n`;
                message += `   🌤 WARM: ${yearly.byType?.warm || 0} ta\n`;
                message += `   ❄️ COLD: ${yearly.byType?.cold || 0} ta\n`;
                message += `   ✅ Yopilgan: ${yearly.byStatus?.closed || 0} ta\n`;
                message += `   📈 Konversiya: ${yearly.conversion || 0}%\n`;
                if (yearly.monthly && yearly.monthly.some((m) => m.total > 0)) {
                    message += '\n<b>Oylar boʻyicha:</b>\n';
                    yearly.monthly.forEach((m) => {
                        if (m.total > 0) {
                            message += `   ${m.monthName}: ${m.total} ta (${m.closed} ta yopilgan)\n`;
                        }
                    });
                }
            }
            else {
                message += `   ${yearly?.message || `${new Date().getFullYear()} yil uchun lead maʼlumotlari mavjud emas`}\n`;
            }
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('LeadStats xatosi:', error);
            await ctx.reply('❌ Lead statistikasini koʻrishda xatolik yuz berdi.');
        }
    }
    async onKpiStats(ctx) {
        try {
            const [daily, weekly, monthly, yearly] = await Promise.all([
                this.kpiService.getKpiStats('day').catch(() => null),
                this.kpiService.getKpiStats('week').catch(() => null),
                this.kpiService.getKpiStats('month').catch(() => null),
                this.kpiService.getYearStats().catch(() => null)
            ]);
            let message = '💰 <b>KPI STATISTIKASI</b>\n\n';
            message += '<b>📅 KUNLIK:</b>\n';
            if (daily && daily.total > 0) {
                message += `   Jami: ${daily.total} ta\n`;
                message += `   Summa: ${daily.amount.toLocaleString()} soʻm\n`;
            }
            else {
                message += `   ${daily?.message || 'Bugungi kun uchun KPI maʼlumotlari mavjud emas'}\n`;
            }
            message += '\n';
            message += '<b>📆 HAFTALIK:</b>\n';
            if (weekly && weekly.total > 0) {
                message += `   Jami: ${weekly.total} ta\n`;
                message += `   Summa: ${weekly.amount.toLocaleString()} soʻm\n`;
            }
            else {
                message += `   ${weekly?.message || 'Oxirgi 7 kun uchun KPI maʼlumotlari mavjud emas'}\n`;
            }
            message += '\n';
            message += '<b>📊 OYLIK:</b>\n';
            if (monthly && monthly.total > 0) {
                message += `   Jami: ${monthly.total} ta\n`;
                message += `   Summa: ${monthly.amount.toLocaleString()} soʻm\n`;
                message += `   📋 Registrar: ${monthly.byType?.registrar || 0} ta\n`;
                message += `   🎮 Operator: ${monthly.byType?.operator || 0} ta\n`;
            }
            else {
                message += `   ${monthly?.message || 'Bu oy uchun KPI maʼlumotlari mavjud emas'}\n`;
            }
            message += '\n';
            message += '<b>📈 YILLIK:</b>\n';
            if (yearly && yearly.total > 0) {
                message += `   Jami: ${yearly.total} ta\n`;
                message += `   Summa: ${yearly.amount.toLocaleString()} soʻm\n`;
                message += `   📋 Registrar: ${yearly.byType?.registrar || 0} ta\n`;
                message += `   🎮 Operator: ${yearly.byType?.operator || 0} ta\n\n`;
                if (yearly.monthly && yearly.monthly.some((m) => m.count > 0)) {
                    message += '<b>Oylar boʻyicha:</b>\n';
                    yearly.monthly.forEach((m) => {
                        if (m.count > 0) {
                            message += `   ${m.monthName}: ${m.count} ta (${m.amount.toLocaleString()} soʻm)\n`;
                        }
                    });
                }
            }
            else {
                message += `   ${yearly?.message || `${new Date().getFullYear()} yil uchun KPI maʼlumotlari mavjud emas`}\n`;
            }
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('KpiStats xatosi:', error);
            await ctx.reply('❌ KPI statistikasini koʻrishda xatolik yuz berdi.');
        }
    }
    async onUsers(ctx) {
        try {
            ctx.session.currentMenu = 'users';
            await ctx.replyWithHTML('👥 <b>FOYDALANUVCHILAR BOʻLIMI</b>\n\nTanlang:', this.adminKeyboard.getUserManagementKeyboard());
        }
        catch (error) {
            console.error('Users xatosi:', error);
            await ctx.reply('❌ Foydalanuvchilar boʻlimini ochishda xatolik yuz berdi.');
        }
    }
    async onAllUsers(ctx) {
        try {
            const users = await this.userService.getAllUsers();
            if (!users || users.length === 0) {
                await ctx.reply('👥 Foydalanuvchilar mavjud emas.');
                return;
            }
            let message = '👥 <b>BARChA FOYDALANUVCHILAR</b>\n\n';
            users.slice(0, 20).forEach(u => {
                const icon = u.role === 'admin' ? '👑' : u.role === 'operator' ? '🎮' : '📋';
                message += `${icon} <b>${u.firstName || u.username || 'Nomaʼlum'}</b>\n`;
                message += `   🆔 ${u.telegramId}\n`;
                message += `   📞 ${u.phone || 'Nomaʼlum'}\n`;
                message += `   📋 ${u.role}\n\n`;
            });
            if (users.length > 20) {
                message += `... va yana ${users.length - 20} ta foydalanuvchi`;
            }
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('AllUsers xatosi:', error);
            await ctx.reply('❌ Userlar roʻyxatini koʻrishda xatolik yuz berdi.');
        }
    }
    async onAddOperator(ctx) {
        try {
            await ctx.reply('➕ <b>OPERATOR QO\'SHISH</b>\n\n' +
                'Operator qilmoqchi bo\'lgan foydalanuvchining Telegram ID sini yuboring.\n\n' +
                'Masalan: <code>123456789</code>\n\n' +
                '<i>Foydalanuvchi avval botga /start yozgan bo\'lishi kerak!</i>', { parse_mode: 'HTML' });
            ctx.session = { waitingFor: 'operator_add' };
        }
        catch (error) {
            console.error('AddOperator xatosi:', error);
            await ctx.reply('❌ Operator qo\'shishda xatolik yuz berdi.');
        }
    }
    async onDeleteOperator(ctx) {
        try {
            const operators = await this.userService.getByRole('operator');
            if (operators.length === 0) {
                await ctx.reply('🎮 Operatorlar mavjud emas.');
                return;
            }
            let message = '🎮 <b>OPERATORLAR RO\'YXATI</b>\n\n';
            const buttons = [];
            operators.forEach((op, index) => {
                message += `${index + 1}. ${op.firstName || op.username} (ID: ${op.telegramId})\n`;
                buttons.push([
                    telegraf_1.Markup.button.callback(`❌ ${op.firstName || op.username}`, `delete_operator_${op.telegramId}`)
                ]);
            });
            await ctx.replyWithHTML(message);
            await ctx.reply('O\'chirmoqchi bo\'lgan operatorni tanlang:', {
                reply_markup: { inline_keyboard: buttons }
            });
        }
        catch (error) {
            console.error('DeleteOperator xatosi:', error);
            await ctx.reply('❌ Operator oʻchirishda xatolik yuz berdi.');
        }
    }
    async onAddAdmin(ctx) {
        try {
            await ctx.reply('👑 <b>ADMIN QO\'SHISH</b>\n\n' +
                'Admin qilmoqchi bo\'lgan foydalanuvchining Telegram ID sini yuboring.\n\n' +
                'Masalan: <code>123456789</code>\n\n' +
                '<i>Foydalanuvchi avval botga /start yozgan bo\'lishi kerak!</i>', { parse_mode: 'HTML' });
            ctx.session = { waitingFor: 'admin_add' };
        }
        catch (error) {
            console.error('AddAdmin xatosi:', error);
            await ctx.reply('❌ Admin qo\'shishda xatolik yuz berdi.');
        }
    }
    async onDeleteAdmin(ctx) {
        try {
            const admins = await this.userService.getByRole('admin');
            if (admins.length === 0) {
                await ctx.reply('👑 Adminlar mavjud emas.');
                return;
            }
            let message = '👑 <b>ADMINLAR RO\'YXATI</b>\n\n';
            const buttons = [];
            admins.forEach((admin, index) => {
                message += `${index + 1}. ${admin.firstName || admin.username} (ID: ${admin.telegramId})\n`;
                buttons.push([
                    telegraf_1.Markup.button.callback(`❌ ${admin.firstName || admin.username}`, `delete_admin_${admin.telegramId}`)
                ]);
            });
            await ctx.replyWithHTML(message);
            await ctx.reply('O\'chirmoqchi bo\'lgan adminni tanlang:', {
                reply_markup: { inline_keyboard: buttons }
            });
        }
        catch (error) {
            console.error('DeleteAdmin xatosi:', error);
            await ctx.reply('❌ Admin oʻchirishda xatolik yuz berdi.');
        }
    }
    async onChangeRole(ctx) {
        try {
            await ctx.reply('📋 <b>ROL O\'ZGARTIRISH</b>\n\n' +
                'Rol o\'zgartirmoqchi bo\'lgan foydalanuvchining Telegram ID sini va yangi rolini yuboring.\n\n' +
                'Masalan: <code>123456789 operator</code>\n\n' +
                'Rollar: <code>registrar</code>, <code>operator</code>, <code>admin</code>', { parse_mode: 'HTML' });
            ctx.session = { waitingFor: 'role_change' };
        }
        catch (error) {
            console.error('ChangeRole xatosi:', error);
            await ctx.reply('❌ Rol oʻzgartirishda xatolik yuz berdi.');
        }
    }
    async onText(ctx) {
        try {
            if (!ctx.message || !('text' in ctx.message)) {
                return;
            }
            const text = ctx.message.text;
            const session = ctx.session;
            if (!session?.waitingFor)
                return;
            if (session.waitingFor === 'admin_add') {
                const telegramId = text.trim();
                if (!/^\d+$/.test(telegramId)) {
                    await ctx.reply('❌ Noto\'g\'ri format. Faqat raqam kiriting!');
                    return;
                }
                const user = await this.userService.findByTelegramId(telegramId);
                if (!user) {
                    await ctx.reply('❌ Bu Telegram ID li foydalanuvchi topilmadi.\n' +
                        'Foydalanuvchi avval botga /start yozishi kerak!');
                    ctx.session = {};
                    return;
                }
                if (user.role === 'admin') {
                    await ctx.reply('ℹ️ Bu foydalanuvchi allaqachon admin!');
                }
                else {
                    await this.userService.updateRole(user.id, 'admin');
                    await ctx.reply(`✅ ${user.firstName || user.username} muvaffaqiyatli admin qilindi!`);
                }
                ctx.session = {};
            }
            else if (session.waitingFor === 'operator_add') {
                const telegramId = text.trim();
                if (!/^\d+$/.test(telegramId)) {
                    await ctx.reply('❌ Noto\'g\'ri format. Faqat raqam kiriting!');
                    return;
                }
                const user = await this.userService.findByTelegramId(telegramId);
                if (!user) {
                    await ctx.reply('❌ Bu Telegram ID li foydalanuvchi topilmadi.\n' +
                        'Foydalanuvchi avval botga /start yozishi kerak!');
                    ctx.session = {};
                    return;
                }
                if (user.role === 'operator') {
                    await ctx.reply('ℹ️ Bu foydalanuvchi allaqachon operator!');
                }
                else {
                    await this.userService.updateRole(user.id, 'operator');
                    await ctx.reply(`✅ ${user.firstName || user.username} muvaffaqiyatli operator qilindi!`);
                }
                ctx.session = {};
            }
            else if (session.waitingFor === 'role_change') {
                const parts = text.split(' ');
                if (parts.length !== 2) {
                    await ctx.reply('❌ Noto\'g\'ri format. Masalan: <code>123456789 operator</code>');
                    return;
                }
                const [telegramId, newRole] = parts;
                if (!/^\d+$/.test(telegramId)) {
                    await ctx.reply('❌ Noto\'g\'ri Telegram ID format!');
                    return;
                }
                if (!['registrar', 'operator', 'admin'].includes(newRole)) {
                    await ctx.reply('❌ Noto\'g\'ri rol! Registrar, operator yoki admin bo\'lishi kerak.');
                    return;
                }
                const user = await this.userService.findByTelegramId(telegramId);
                if (!user) {
                    await ctx.reply('❌ Bu Telegram ID li foydalanuvchi topilmadi.\n' +
                        'Foydalanuvchi avval botga /start yozishi kerak!');
                    ctx.session = {};
                    return;
                }
                await this.userService.updateRole(user.id, newRole);
                await ctx.reply(`✅ ${user.firstName || user.username} roli ${newRole} ga oʻzgartirildi!`);
                ctx.session = {};
            }
        }
        catch (error) {
            console.error('Text handler xatosi:', error);
        }
    }
    async onDeleteAdminCallback(ctx) {
        try {
            const telegramId = ctx.callbackQuery['data'].split('_')[2];
            const user = await this.userService.findByTelegramId(telegramId);
            if (!user) {
                await ctx.answerCbQuery('❌ Foydalanuvchi topilmadi');
                await ctx.deleteMessage();
                return;
            }
            const adminCount = await this.userService.getCountByRole('admin');
            if (adminCount <= 1 && user.role === 'admin') {
                await ctx.answerCbQuery('❌ Kamida 1 ta admin bo\'lishi kerak!');
                return;
            }
            await this.userService.updateRole(user.id, 'registrar');
            await ctx.answerCbQuery('✅ Admin o\'chirildi');
            await ctx.editMessageText(`✅ ${user.firstName || user.username} adminlikdan olib tashlandi.`);
        }
        catch (error) {
            console.error('DeleteAdminCallback xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onDeleteOperatorCallback(ctx) {
        try {
            const telegramId = ctx.callbackQuery['data'].split('_')[2];
            const user = await this.userService.findByTelegramId(telegramId);
            if (!user) {
                await ctx.answerCbQuery('❌ Foydalanuvchi topilmadi');
                await ctx.deleteMessage();
                return;
            }
            await this.userService.updateRole(user.id, 'registrar');
            await ctx.answerCbQuery('✅ Operator o\'chirildi');
            await ctx.editMessageText(`✅ ${user.firstName || user.username} operatorlikdan olib tashlandi.`);
        }
        catch (error) {
            console.error('DeleteOperatorCallback xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onCars(ctx) {
        try {
            ctx.session.currentMenu = 'cars';
            await ctx.replyWithHTML('🚗 <b>AVTOMOBILLAR BOʻLIMI</b>\n\nQuyidagi boʻlimlardan birini tanlang:', this.adminKeyboard.getCarsKeyboard());
        }
        catch (error) {
            console.error('Cars xatosi:', error);
            await ctx.reply('❌ Avtomobillar boʻlimini ochishda xatolik yuz berdi.');
        }
    }
    async onAllCars(ctx) {
        try {
            const cars = await this.carService.findAllWithInsurances();
            if (!cars || cars.length === 0) {
                await ctx.reply('🚗 Avtomobillar mavjud emas.');
                return;
            }
            let message = '🚗 <b>BARChA AVTOMOBILLAR</b>\n\n';
            cars.slice(0, 10).forEach((car, index) => {
                const activeInsurance = car.insurances?.find(i => i.status === 'active');
                const endDate = activeInsurance
                    ? new Date(activeInsurance.endDate).toLocaleDateString('uz-UZ')
                    : 'Mavjud emas';
                message += `${index + 1}. <b>${car.plateNumber}</b>\n`;
                message += `   📞 ${car.ownerPhone}\n`;
                message += `   👤 ${car.ownerName || 'Nomaʼlum'}\n`;
                message += `   📅 Sugʻurta: ${endDate}\n`;
                message += `   🆔 ID: ${car.id}\n\n`;
            });
            if (cars.length > 10) {
                message += `... va yana ${cars.length - 10} ta avtomobil`;
            }
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('AllCars xatosi:', error);
            await ctx.reply('❌ Avtomobillarni koʻrishda xatolik yuz berdi.');
        }
    }
    async onAddCarAdmin(ctx) {
        try {
            await ctx.scene.enter(bot_constants_1.SCENES.addCar);
        }
        catch (error) {
            console.error('AddCarAdmin xatosi:', error);
            await ctx.reply('❌ Avtomobil qoʻshishda xatolik yuz berdi.');
        }
    }
    async onExpiringCars(ctx) {
        try {
            const expiringCars = await this.carService.getExpiringCars(30);
            if (!expiringCars || expiringCars.length === 0) {
                await ctx.reply('✅ Sugʻurtasi 30 kun ichida tugaydigan avtomobillar mavjud emas.');
                return;
            }
            let message = '⚠️ <b>30 KUN ICHIDA SUGʻURTASI TUGA DIGANLAR</b>\n\n';
            expiringCars.forEach((car, index) => {
                const activeInsurance = car.insurances?.find(i => i.status === 'active');
                if (activeInsurance) {
                    const daysLeft = date_util_1.DateUtil.daysRemaining(activeInsurance.endDate);
                    const endDate = new Date(activeInsurance.endDate).toLocaleDateString('uz-UZ');
                    message += `${index + 1}. <b>${car.plateNumber}</b>\n`;
                    message += `   📞 ${car.ownerPhone}\n`;
                    message += `   📅 Tugash sanasi: ${endDate}\n`;
                    message += `   ⏳ ${daysLeft} kun qoldi\n\n`;
                }
            });
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('ExpiringCars xatosi:', error);
            await ctx.reply('❌ Maʼlumotlarni olishda xatolik yuz berdi.');
        }
    }
    async onCarStats(ctx) {
        try {
            const stats = await this.carService.getCarStats();
            await ctx.replyWithHTML(`📊 <b>AVTOMOBIL STATISTIKASI</b>\n\n` +
                `🚗 Jami avtomobillar: ${stats.total} ta\n` +
                `✅ Aktiv sugʻurta: ${stats.active} ta\n` +
                `⚠️ 30 kunda tugaydigan: ${stats.expiring} ta\n` +
                `❌ Muddati oʻtgan: ${stats.expired} ta\n\n` +
                `📅 Bugun qoʻshilgan: ${stats.today} ta\n` +
                `📆 Shu oyda: ${stats.month} ta`);
        }
        catch (error) {
            console.error('CarStats xatosi:', error);
            await ctx.reply('❌ Statistikani olishda xatolik yuz berdi.');
        }
    }
    async onInsurances(ctx) {
        try {
            ctx.session.currentMenu = 'insurances';
            await ctx.replyWithHTML('📋 <b>SUGʻURTA BOʻLIMI</b>\n\nQuyidagi boʻlimlardan birini tanlang:', this.adminKeyboard.getInsuranceKeyboard());
        }
        catch (error) {
            console.error('Insurances xatosi:', error);
            await ctx.reply('❌ Sugʻurta boʻlimini ochishda xatolik yuz berdi.');
        }
    }
    async onActiveInsurances(ctx) {
        try {
            const insurances = await this.insuranceService.getActive();
            if (!insurances || insurances.length === 0) {
                await ctx.reply('📋 Aktiv sugʻurtalar mavjud emas.');
                return;
            }
            let message = '✅ <b>AKTIV SUGʻURTALAR</b>\n\n';
            insurances.slice(0, 10).forEach((ins, index) => {
                const endDate = new Date(ins.endDate).toLocaleDateString('uz-UZ');
                message += `${index + 1}. 🚗 <b>${ins.car?.plateNumber}</b>\n`;
                message += `   📅 Tugash: ${endDate}\n`;
                message += `   📞 ${ins.car?.ownerPhone}\n\n`;
            });
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('ActiveInsurances xatosi:', error);
            await ctx.reply('❌ Maʼlumotlarni olishda xatolik yuz berdi.');
        }
    }
    async onExpiredInsurances(ctx) {
        try {
            const expired = await this.insuranceService.getExpired();
            if (!expired || expired.length === 0) {
                await ctx.reply('✅ Muddati oʻtgan sugʻurtalar mavjud emas.');
                return;
            }
            let message = '❌ <b>MUDDATI OʻTGAN SUGʻURTALAR</b>\n\n';
            expired.slice(0, 10).forEach((ins, index) => {
                const endDate = new Date(ins.endDate).toLocaleDateString('uz-UZ');
                message += `${index + 1}. 🚗 <b>${ins.car?.plateNumber}</b>\n`;
                message += `   📅 Tugagan sana: ${endDate}\n`;
                message += `   📞 ${ins.car?.ownerPhone}\n\n`;
            });
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('ExpiredInsurances xatosi:', error);
            await ctx.reply('❌ Maʼlumotlarni olishda xatolik yuz berdi.');
        }
    }
    async onInsuranceStats(ctx) {
        try {
            const stats = await this.insuranceService.getStats();
            await ctx.replyWithHTML(`📊 <b>SUGʻURTA STATISTIKASI</b>\n\n` +
                `✅ Aktiv: ${stats.active} ta\n` +
                `⚠️ 30 kunda tugaydigan: ${stats.expiring} ta\n` +
                `❌ Muddati oʻtgan: ${stats.expired} ta\n` +
                `🔄 Yangilangan: ${stats.renewed || 0} ta\n\n` +
                `📅 Shu oyda: ${stats.monthly || 0} ta`);
        }
        catch (error) {
            console.error('InsuranceStats xatosi:', error);
            await ctx.reply('❌ Statistikani olishda xatolik yuz berdi.');
        }
    }
    async onAdminLeads(ctx) {
        try {
            ctx.session.currentMenu = 'leads';
            await ctx.replyWithHTML('📋 <b>LEADLAR BOʻLIMI</b>\n\nTanlang:', this.adminKeyboard.getLeadManagementKeyboard());
        }
        catch (error) {
            console.error('AdminLeads xatosi:', error);
            await ctx.reply('❌ Leadlar boʻlimini ochishda xatolik yuz berdi.');
        }
    }
    async onLeadReport(ctx) {
        try {
            const report = await this.leadService.getDailyReport();
            await ctx.replyWithHTML(`📊 <b>LEAD HISOBOTI</b>\n\n` +
                `📅 Sana: ${new Date(report.date).toLocaleDateString('uz-UZ')}\n` +
                `📋 Jami: ${report.totalLeads} ta\n` +
                `🔥 HOT: ${report.byType.hot} ta\n` +
                `🌤 WARM: ${report.byType.warm} ta\n` +
                `❄️ COLD: ${report.byType.cold} ta`);
        }
        catch (error) {
            console.error('LeadReport xatosi:', error);
            await ctx.reply('❌ Lead hisobotini koʻrishda xatolik yuz berdi.');
        }
    }
    async onAssignLeads(ctx) {
        try {
            const assigned = await this.leadService.assignLeadsToOperators();
            await ctx.reply(`📤 ${assigned} ta lead operatorlarga taqsimlandi.`);
        }
        catch (error) {
            console.error('AssignLeads xatosi:', error);
            await ctx.reply('❌ Leadlarni taqsimlashda xatolik yuz berdi.');
        }
    }
    async onFinance(ctx) {
        try {
            ctx.session.currentMenu = 'finance';
            await ctx.replyWithHTML('💰 <b>MOLIYA BOʻLIMI</b>\n\nQuyidagi boʻlimlardan birini tanlang:', this.adminKeyboard.getFinanceKeyboard());
        }
        catch (error) {
            console.error('Finance xatosi:', error);
            await ctx.reply('❌ Moliya boʻlimini ochishda xatolik yuz berdi.');
        }
    }
    async onPayments(ctx) {
        try {
            const payments = await this.kpiService.getPendingPayments();
            if (!payments || payments.length === 0) {
                await ctx.reply('💰 Kutilayotgan toʻlovlar mavjud emas.');
                return;
            }
            let message = '💰 <b>TOʻLOVLAR</b>\n\n';
            payments.forEach(p => {
                message += `👤 ${p.name}: ${p.amount.toLocaleString()} soʻm\n`;
            });
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('Payments xatosi:', error);
            await ctx.reply('❌ Toʻlovlarni koʻrishda xatolik yuz berdi.');
        }
    }
    async onCalculateKpi(ctx) {
        try {
            await ctx.reply('💳 KPI hisoblanmoqda...');
        }
        catch (error) {
            console.error('CalculateKpi xatosi:', error);
            await ctx.reply('❌ KPI hisoblashda xatolik yuz berdi.');
        }
    }
    async onMonthlyFinance(ctx) {
        try {
            const monthStats = await this.kpiService.getMonthTotal();
            await ctx.replyWithHTML(`📊 <b>OYLIK MOLIYA</b>\n\n` +
                `💰 Jami toʻlovlar: ${monthStats.toLocaleString()} soʻm`);
        }
        catch (error) {
            console.error('MonthlyFinance xatosi:', error);
            await ctx.reply('❌ Oylik moliyani koʻrishda xatolik yuz berdi.');
        }
    }
    async onIncome(ctx) {
        try {
            const yearStats = await this.kpiService.getYearStats();
            await ctx.replyWithHTML(`📈 <b>DAROMAD</b>\n\n` +
                `💰 Jami: ${yearStats.amount.toLocaleString()} soʻm`);
        }
        catch (error) {
            console.error('Income xatosi:', error);
            await ctx.reply('❌ Daromadni koʻrishda xatolik yuz berdi.');
        }
    }
    async onReports(ctx) {
        try {
            ctx.session.currentMenu = 'reports';
            await ctx.replyWithHTML('📊 <b>HISOBOTLAR BOʻLIMI</b>\n\nTanlang:', this.adminKeyboard.getReportsKeyboard());
        }
        catch (error) {
            console.error('Reports xatosi:', error);
            await ctx.reply('❌ Hisobotlar boʻlimini ochishda xatolik yuz berdi.');
        }
    }
    async onOperatorReport(ctx) {
        try {
            const ops = await this.leadService.getOperatorsRating();
            if (!ops || ops.length === 0) {
                await ctx.reply('📊 Operator hisoboti mavjud emas.');
                return;
            }
            let message = '📊 <b>OPERATOR HISOBOTI</b>\n\n';
            ops.slice(0, 10).forEach(o => {
                message += `👤 ${o.name}: ${o.closedLeads} ta lead, ${o.totalEarned.toLocaleString()} soʻm\n`;
            });
            await ctx.replyWithHTML(message);
        }
        catch (error) {
            console.error('OperatorReport xatosi:', error);
            await ctx.reply('❌ Operator hisobotini koʻrishda xatolik yuz berdi.');
        }
    }
    async onLeadReportFull(ctx) {
        try {
            const leads = await this.leadService.exportLeads();
            await ctx.replyWithHTML(`📋 <b>LEAD HISOBOTI</b>\n\n` +
                `Jami leadlar: ${leads.length} ta\n` +
                `✅ Yopilgan: ${leads.filter(l => l.status === 'closed').length} ta\n` +
                `⏳ Yangi: ${leads.filter(l => l.status === 'new').length} ta`);
        }
        catch (error) {
            console.error('LeadReportFull xatosi:', error);
            await ctx.reply('❌ Lead hisobotini koʻrishda xatolik yuz berdi.');
        }
    }
    async onCarReport(ctx) {
        try {
            const cars = await this.carService.findAll();
            await ctx.replyWithHTML(`🚗 <b>AVTOMOBIL HISOBOTI</b>\n\n` +
                `Jami avtomobillar: ${cars.length} ta`);
        }
        catch (error) {
            console.error('CarReport xatosi:', error);
            await ctx.reply('❌ Avtomobil hisobotini koʻrishda xatolik yuz berdi.');
        }
    }
    async onFinanceReport(ctx) {
        try {
            const yearStats = await this.kpiService.getYearStats();
            await ctx.replyWithHTML(`💰 <b>MOLIYA HISOBOTI</b>\n\n` +
                `Yillik daromad: ${yearStats.amount.toLocaleString()} soʻm`);
        }
        catch (error) {
            console.error('FinanceReport xatosi:', error);
            await ctx.reply('❌ Moliya hisobotini koʻrishda xatolik yuz berdi.');
        }
    }
    async onSettings(ctx) {
        try {
            ctx.session.currentMenu = 'settings';
            await ctx.replyWithHTML('⚙️ <b>SOZLAMALAR BOʻLIMI</b>\n\nTanlang:', this.adminKeyboard.getSettingsKeyboard());
        }
        catch (error) {
            console.error('Settings xatosi:', error);
            await ctx.reply('❌ Sozlamalar boʻlimini ochishda xatolik yuz berdi.');
        }
    }
    async onKpiSettings(ctx) {
        try {
            await ctx.reply('⚙️ KPI sozlamalari: /kpi 2500 5000 7000');
        }
        catch (error) {
            console.error('KpiSettings xatosi:', error);
            await ctx.reply('❌ KPI sozlamalarini koʻrishda xatolik yuz berdi.');
        }
    }
    async onNotifications(ctx) {
        try {
            await ctx.reply('🔔 Bildirishnomalar sozlamalari');
        }
        catch (error) {
            console.error('Notifications xatosi:', error);
            await ctx.reply('❌ Bildirishnomalarni koʻrishda xatolik yuz berdi.');
        }
    }
    async onWorkTime(ctx) {
        try {
            await ctx.reply('🕒 Ish vaqti: 09:00 - 18:00');
        }
        catch (error) {
            console.error('WorkTime xatosi:', error);
            await ctx.reply('❌ Ish vaqtini koʻrishda xatolik yuz berdi.');
        }
    }
    async onBackup(ctx) {
        try {
            await ctx.reply('💾 Backup yaratilmoqda...');
        }
        catch (error) {
            console.error('Backup xatosi:', error);
            await ctx.reply('❌ Backup yaratishda xatolik yuz berdi.');
        }
    }
    async onLeadClose(ctx) {
        try {
            const leadId = parseInt(ctx.callbackQuery['data'].split('_')[1]);
            const user = await this.botService.findOrCreateUser(ctx.from);
            await this.leadService.updateLeadStatus(leadId, 'closed', user.id);
            await ctx.answerCbQuery('✅ Lead yopildi');
            await ctx.editMessageText('Lead muvaffaqiyatli yopildi!');
        }
        catch (error) {
            console.error('LeadClose xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onLeadLater(ctx) {
        try {
            const leadId = parseInt(ctx.callbackQuery['data'].split('_')[1]);
            const user = await this.botService.findOrCreateUser(ctx.from);
            await this.leadService.updateLeadStatus(leadId, 'postponed', user.id, 'Keyinroq qoʻngʻiroq qilish kerak');
            await ctx.answerCbQuery('⏳ Keyinroq eslatiladi');
            await ctx.editMessageText('Eslatma belgilandi!');
        }
        catch (error) {
            console.error('LeadLater xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onLeadReject(ctx) {
        try {
            const leadId = parseInt(ctx.callbackQuery['data'].split('_')[1]);
            const user = await this.botService.findOrCreateUser(ctx.from);
            await this.leadService.updateLeadStatus(leadId, 'rejected', user.id, 'Mijoz rad etdi');
            await ctx.answerCbQuery('✖ Lead rad etildi');
            await ctx.editMessageText('Lead rad etildi!');
        }
        catch (error) {
            console.error('LeadReject xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onLeadCall(ctx) {
        try {
            const leadId = parseInt(ctx.callbackQuery['data'].split('_')[1]);
            await ctx.answerCbQuery('📞 Qoʻngʻiroq qilinadi');
            await ctx.reply('Mijozga qoʻngʻiroq qiling va natijani kiriting:');
        }
        catch (error) {
            console.error('LeadCall xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onRoleRegistrar(ctx) {
        try {
            await ctx.answerCbQuery('📋 Registrar roli tanlandi');
            await ctx.editMessageText('Registrar roliga oʻzgartirildi');
        }
        catch (error) {
            console.error('RoleRegistrar xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onRoleOperator(ctx) {
        try {
            await ctx.answerCbQuery('🎮 Operator roli tanlandi');
            await ctx.editMessageText('Operator roliga oʻzgartirildi');
        }
        catch (error) {
            console.error('RoleOperator xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onRoleAdmin(ctx) {
        try {
            await ctx.answerCbQuery('👑 Admin roli tanlandi');
            await ctx.editMessageText('Admin roliga oʻzgartirildi');
        }
        catch (error) {
            console.error('RoleAdmin xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onRoleCancel(ctx) {
        try {
            await ctx.answerCbQuery('❌ Bekor qilindi');
            await ctx.deleteMessage();
        }
        catch (error) {
            console.error('RoleCancel xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onExportDaily(ctx) {
        try {
            await ctx.answerCbQuery('📅 Kunlik eksport');
            await ctx.reply('Kunlik eksport tayyorlanmoqda...');
        }
        catch (error) {
            console.error('ExportDaily xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onExportMonthly(ctx) {
        try {
            await ctx.answerCbQuery('📆 Oylik eksport');
            await ctx.reply('Oylik eksport tayyorlanmoqda...');
        }
        catch (error) {
            console.error('ExportMonthly xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onExportAll(ctx) {
        try {
            await ctx.answerCbQuery('📊 Toʻliq eksport');
            await ctx.reply('Toʻliq eksport tayyorlanmoqda...');
        }
        catch (error) {
            console.error('ExportAll xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onExportExcel(ctx) {
        try {
            await ctx.answerCbQuery('📥 Excel yuklanmoqda');
            await ctx.reply('Excel fayl tayyorlanmoqda...');
        }
        catch (error) {
            console.error('ExportExcel xatosi:', error);
            await ctx.answerCbQuery('❌ Xatolik yuz berdi');
        }
    }
    async onBack(ctx) {
        try {
            console.log('⬅️ Orqaga tugmasi bosildi, currentMenu:', ctx.session?.currentMenu);
            const user = await this.botService.findOrCreateUser(ctx.from);
            if (ctx.scene?.current) {
                await ctx.scene.leave();
            }
            if (!ctx.session)
                ctx.session = {};
            const currentMenu = ctx.session.currentMenu || 'main';
            if (currentMenu === 'admin') {
                ctx.session.currentMenu = 'main';
                await ctx.reply('🏠 Asosiy menyu', this.mainKeyboard.getMainKeyboard(user.role));
            }
            else if (currentMenu === 'stats' || currentMenu === 'users' ||
                currentMenu === 'cars' || currentMenu === 'insurances' ||
                currentMenu === 'leads' || currentMenu === 'finance' ||
                currentMenu === 'reports' || currentMenu === 'settings') {
                ctx.session.currentMenu = 'admin';
                await ctx.reply('👑 Admin panel', this.adminKeyboard.getAdminMainKeyboard());
            }
            else if (currentMenu === 'operator_leads') {
                ctx.session.currentMenu = 'main';
                await ctx.reply('🏠 Asosiy menyu', this.mainKeyboard.getMainKeyboard(user.role));
            }
            else {
                ctx.session.currentMenu = 'main';
                await ctx.reply('🏠 Asosiy menyu', this.mainKeyboard.getMainKeyboard(user.role));
            }
        }
        catch (error) {
            console.error('Back xatosi:', error);
            await ctx.reply('❌ Orqaga qaytishda xatolik yuz berdi.');
        }
    }
    async onCancel(ctx) {
        try {
            if (ctx.scene)
                await ctx.scene.leave();
            const user = await this.botService.findOrCreateUser(ctx.from);
            await ctx.reply('❌ Amal bekor qilindi', this.mainKeyboard.getMainKeyboard(user.role));
        }
        catch (error) {
            console.error('Cancel xatosi:', error);
            await ctx.reply('❌ Bekor qilishda xatolik yuz berdi.');
        }
    }
};
exports.BotUpdate = BotUpdate;
__decorate([
    (0, nestjs_telegraf_1.Start)(),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onStart", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🚗 Avtomobil qo\'shish'),
    (0, common_1.UseGuards)(registrar_guard_1.RegistrarGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onAddCar", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🏠 Mening natijam'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onMyStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📄 Qoidalar'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onRules", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📞 Yordam'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onHelp", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📋 Leadlar'),
    (0, common_1.UseGuards)(operator_guard_1.OperatorGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onLeads", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🔥 HOT leadlar'),
    (0, common_1.UseGuards)(operator_guard_1.OperatorGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onHotLeads", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🌤 WARM leadlar'),
    (0, common_1.UseGuards)(operator_guard_1.OperatorGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onWarmLeads", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('❄️ COLD leadlar'),
    (0, common_1.UseGuards)(operator_guard_1.OperatorGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onColdLeads", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('✅ Yopilganlar'),
    (0, common_1.UseGuards)(operator_guard_1.OperatorGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onClosedLeads", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 Mening statistikam'),
    (0, common_1.UseGuards)(operator_guard_1.OperatorGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onOperatorStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('👑 Admin panel'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onAdminPanel", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 Statistika'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 Bugun'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onTodayStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📆 Shu oy'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onMonthStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📈 Yillik'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onYearStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🏆 Reyting'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onRating", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📉 Lead statistikasi'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onLeadStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 KPI statistikasi'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onKpiStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('👥 Foydalanuvchilar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onUsers", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('👥 Barcha userlar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onAllUsers", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('➕ Operator qo\'shish'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onAddOperator", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('✖️ Operator o\'chirish'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onDeleteOperator", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('👑 Admin qo\'shish'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onAddAdmin", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('✖️ Admin o\'chirish'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onDeleteAdmin", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📋 Rol o\'zgartirish'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onChangeRole", null);
__decorate([
    (0, nestjs_telegraf_1.On)('text'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onText", null);
__decorate([
    (0, nestjs_telegraf_1.Action)(/^delete_admin_(\d+)$/),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onDeleteAdminCallback", null);
__decorate([
    (0, nestjs_telegraf_1.Action)(/^delete_operator_(\d+)$/),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onDeleteOperatorCallback", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🚗 Avtomobillar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onCars", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🚗 Barcha avtomobillar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onAllCars", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('➕ Avtomobil qo\'shish'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onAddCarAdmin", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📋 Sug\'urta muddati tugaydiganlar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onExpiringCars", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 Avtomobil statistikasi'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onCarStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🚙 Sug\'urtalar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onInsurances", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📋 Aktiv sug\'urtalar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onActiveInsurances", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('❌ Muddati o\'tganlar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onExpiredInsurances", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 Sug\'urta statistikasi'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onInsuranceStats", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📋 Leadlar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onAdminLeads", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 Lead hisobot'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onLeadReport", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📤 Lead taqsimlash'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onAssignLeads", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('💰 Moliya'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onFinance", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('💰 To\'lovlar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onPayments", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('💳 KPI hisoblash'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onCalculateKpi", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 Oylik moliya'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onMonthlyFinance", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📈 Daromad'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onIncome", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 Hisobotlar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onReports", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📊 Operator hisoboti'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onOperatorReport", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('📋 Lead hisoboti'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onLeadReportFull", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🚗 Avtomobil hisoboti'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onCarReport", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('💰 Moliya hisoboti'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onFinanceReport", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('⚙️ Sozlamalar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onSettings", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('⚙️ KPI sozlamalari'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onKpiSettings", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🔔 Bildirishnomalar'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onNotifications", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('🕒 Ish vaqti'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onWorkTime", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('💾 Backup'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onBackup", null);
__decorate([
    (0, nestjs_telegraf_1.Action)(/^close_(\d+)$/),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onLeadClose", null);
__decorate([
    (0, nestjs_telegraf_1.Action)(/^later_(\d+)$/),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onLeadLater", null);
__decorate([
    (0, nestjs_telegraf_1.Action)(/^reject_(\d+)$/),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onLeadReject", null);
__decorate([
    (0, nestjs_telegraf_1.Action)(/^call_(\d+)$/),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onLeadCall", null);
__decorate([
    (0, nestjs_telegraf_1.Action)('roleRegistrar'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onRoleRegistrar", null);
__decorate([
    (0, nestjs_telegraf_1.Action)('roleOperator'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onRoleOperator", null);
__decorate([
    (0, nestjs_telegraf_1.Action)('roleAdmin'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onRoleAdmin", null);
__decorate([
    (0, nestjs_telegraf_1.Action)('role_cancel'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onRoleCancel", null);
__decorate([
    (0, nestjs_telegraf_1.Action)('exportDaily'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onExportDaily", null);
__decorate([
    (0, nestjs_telegraf_1.Action)('exportMonthly'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onExportMonthly", null);
__decorate([
    (0, nestjs_telegraf_1.Action)('exportAll'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onExportAll", null);
__decorate([
    (0, nestjs_telegraf_1.Action)('exportExcel'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onExportExcel", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('⬅️ Orqaga'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onBack", null);
__decorate([
    (0, nestjs_telegraf_1.Hears)('❌ Bekor qilish'),
    __param(0, (0, nestjs_telegraf_1.Ctx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BotUpdate.prototype, "onCancel", null);
exports.BotUpdate = BotUpdate = __decorate([
    (0, nestjs_telegraf_1.Update)(),
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [bot_service_1.BotService,
        main_keyboard_1.MainKeyboard,
        admin_keyboard_1.AdminKeyboard,
        operator_keyboard_1.OperatorKeyboard,
        lead_service_1.LeadService,
        user_service_1.UserService,
        car_service_1.CarService,
        kpi_service_1.KpiService,
        insurance_service_1.InsuranceService])
], BotUpdate);
//# sourceMappingURL=bot.update.js.map
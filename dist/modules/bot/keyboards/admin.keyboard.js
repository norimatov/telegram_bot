"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminKeyboard = void 0;
const common_1 = require("@nestjs/common");
const telegraf_1 = require("telegraf");
let AdminKeyboard = class AdminKeyboard {
    getAdminMainKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['📊 Statistika', '👥 Foydalanuvchilar'],
            ['🚗 Avtomobillar', '📋 Leadlar'],
            ['💰 Moliya', '📊 Hisobotlar'],
            ['⚙️ Sozlamalar', '⬅️ Orqaga']
        ]).resize();
    }
    getStatsKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['📊 Bugun', '📆 Shu oy'],
            ['📈 Yillik', '🏆 Reyting'],
            ['📉 Lead statistikasi', '📊 KPI statistikasi'],
            ['⬅️ Orqaga']
        ]).resize();
    }
    getUserManagementKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['👥 Barcha userlar', '➕ Operator qo\'shish'],
            ['✖️ Operator o\'chirish', '👑 Admin qo\'shish'],
            ['📋 Rol o\'zgartirish', '⬅️ Orqaga']
        ]).resize();
    }
    getLeadManagementKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['🔥 HOT leadlar', '🌤 WARM leadlar'],
            ['❄️ COLD leadlar', '✅ Yopilgan leadlar'],
            ['📊 Lead hisobot', '📤 Lead taqsimlash'],
            ['⬅️ Orqaga']
        ]).resize();
    }
    getFinanceKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['💰 To\'lovlar', '💳 KPI hisoblash'],
            ['📊 Oylik moliya', '📈 Daromad'],
            ['📥 Excel export', '⬅️ Orqaga']
        ]).resize();
    }
    getReportsKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['📊 Operator hisoboti', '📋 Lead hisoboti'],
            ['🚗 Avtomobil hisoboti', '💰 Moliya hisoboti'],
            ['📥 Excel export', '⬅️ Orqaga']
        ]).resize();
    }
    getSettingsKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['⚙️ KPI sozlamalari', '🔔 Bildirishnomalar'],
            ['🕒 Ish vaqti', '📝 Qoidalar'],
            ['💾 Backup', '⬅️ Orqaga']
        ]).resize();
    }
    getCarsKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['🚗 Barcha avtomobillar', '➕ Avtomobil qo\'shish'],
            ['📋 Sug\'urta muddati tugaydiganlar', '📊 Avtomobil statistikasi'],
            ['🚙 Sug\'urtalar', '⬅️ Orqaga']
        ]).resize();
    }
    getInsuranceKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['📋 Aktiv sug\'urtalar', '⚠️ Muddat tugaydiganlar'],
            ['❌ Muddati o\'tganlar', '📊 Sug\'urta statistikasi'],
            ['📥 Excel export', '⬅️ Orqaga']
        ]).resize();
    }
    getDateKeyboard(days = 7) {
        const buttons = [];
        const today = new Date();
        for (let i = 0; i < days; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);
            const formattedDate = date.toLocaleDateString('uz-UZ', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
            buttons.push([
                telegraf_1.Markup.button.callback(`📅 ${formattedDate}`, `stats_${date.toISOString().split('T')[0]}`)
            ]);
        }
        return telegraf_1.Markup.inlineKeyboard(buttons);
    }
    getUserRoleKeyboard() {
        return telegraf_1.Markup.inlineKeyboard([
            [
                telegraf_1.Markup.button.callback('📋 Registrar', 'role_registrar'),
                telegraf_1.Markup.button.callback('🎮 Operator', 'role_operator')
            ],
            [
                telegraf_1.Markup.button.callback('👑 Admin', 'role_admin'),
                telegraf_1.Markup.button.callback('❌ Bekor qilish', 'role_cancel')
            ]
        ]);
    }
    getExportKeyboard() {
        return telegraf_1.Markup.inlineKeyboard([
            [
                telegraf_1.Markup.button.callback('📅 Kunlik', 'export_daily'),
                telegraf_1.Markup.button.callback('📆 Oylik', 'export_monthly')
            ],
            [
                telegraf_1.Markup.button.callback('📊 To\'liq', 'export_all'),
                telegraf_1.Markup.button.callback('📥 Excel', 'export_excel')
            ]
        ]);
    }
    getPaymentConfirmKeyboard(paymentId) {
        return telegraf_1.Markup.inlineKeyboard([
            [
                telegraf_1.Markup.button.callback('✅ Tasdiqlash', `pay_confirm_${paymentId}`),
                telegraf_1.Markup.button.callback('❌ Bekor qilish', `pay_cancel_${paymentId}`)
            ]
        ]);
    }
    getOperatorActionKeyboard(operatorId) {
        return telegraf_1.Markup.inlineKeyboard([
            [
                telegraf_1.Markup.button.callback('📊 Statistika', `op_stats_${operatorId}`),
                telegraf_1.Markup.button.callback('💰 To\'lov', `op_pay_${operatorId}`)
            ],
            [
                telegraf_1.Markup.button.callback('✖️ O\'chirish', `op_delete_${operatorId}`),
                telegraf_1.Markup.button.callback('📋 Leadlari', `op_leads_${operatorId}`)
            ]
        ]);
    }
    getLeadAssignKeyboard(leadId, operators) {
        const buttons = [];
        for (const op of operators.slice(0, 3)) {
            buttons.push(telegraf_1.Markup.button.callback(`👤 ${op.name}`, `assign_${leadId}_${op.id}`));
        }
        return telegraf_1.Markup.inlineKeyboard([
            buttons,
            [telegraf_1.Markup.button.callback('⬅️ Orqaga', `cancel_${leadId}`)]
        ]);
    }
};
exports.AdminKeyboard = AdminKeyboard;
exports.AdminKeyboard = AdminKeyboard = __decorate([
    (0, common_1.Injectable)()
], AdminKeyboard);
//# sourceMappingURL=admin.keyboard.js.map
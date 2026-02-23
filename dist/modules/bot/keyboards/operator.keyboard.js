"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OperatorKeyboard = void 0;
const common_1 = require("@nestjs/common");
const telegraf_1 = require("telegraf");
let OperatorKeyboard = class OperatorKeyboard {
    getOperatorMainKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['📋 Leadlar', '📊 Mening statistikam'],
            ['📄 Qoidalar', '📞 Yordam'],
            ['⬅️ Orqaga']
        ]).resize();
    }
    getLeadsMenuKeyboard() {
        return telegraf_1.Markup.keyboard([
            ['🔥 HOT leadlar', '🌤 WARM leadlar'],
            ['❄️ COLD leadlar', '✅ Yopilganlar'],
            ['⬅️ Orqaga']
        ]).resize();
    }
    getLeadStatusKeyboard(leadId) {
        return telegraf_1.Markup.inlineKeyboard([
            [
                telegraf_1.Markup.button.callback('✅ Yopildi', `close_${leadId}`),
                telegraf_1.Markup.button.callback('⏳ Keyinroq', `later_${leadId}`)
            ],
            [
                telegraf_1.Markup.button.callback('✖ Rad etildi', `reject_${leadId}`),
                telegraf_1.Markup.button.callback('📞 Qo\'ng\'iroq', `call_${leadId}`)
            ]
        ]);
    }
    getLeadFilterKeyboard() {
        return telegraf_1.Markup.inlineKeyboard([
            [
                telegraf_1.Markup.button.callback('🔥 HOT', 'filter_hot'),
                telegraf_1.Markup.button.callback('🌤 WARM', 'filter_warm'),
                telegraf_1.Markup.button.callback('❄️ COLD', 'filter_cold')
            ],
            [
                telegraf_1.Markup.button.callback('✅ Yopilgan', 'filter_closed'),
                telegraf_1.Markup.button.callback('✖ Rad etilgan', 'filter_rejected')
            ],
            [
                telegraf_1.Markup.button.callback('📋 Hammasi', 'filter_all')
            ]
        ]);
    }
    getPaginationKeyboard(currentPage, totalPages) {
        const buttons = [];
        if (currentPage > 1) {
            buttons.push(telegraf_1.Markup.button.callback('⬅️', `page_${currentPage - 1}`));
        }
        buttons.push(telegraf_1.Markup.button.callback(`${currentPage}/${totalPages}`, 'current'));
        if (currentPage < totalPages) {
            buttons.push(telegraf_1.Markup.button.callback('➡️', `page_${currentPage + 1}`));
        }
        return telegraf_1.Markup.inlineKeyboard([buttons]);
    }
    getContactKeyboard(phone, carPlate) {
        return telegraf_1.Markup.inlineKeyboard([
            [
                telegraf_1.Markup.button.callback('📞 Telefon qilish', `call_${phone}`),
                telegraf_1.Markup.button.url('💬 Xabar yozish', `https://t.me/+${phone}`)
            ],
            [
                telegraf_1.Markup.button.callback('✅ Lead yopildi', `close_lead`),
                telegraf_1.Markup.button.callback('⏳ Eslatma', `remind_${carPlate}`)
            ]
        ]);
    }
};
exports.OperatorKeyboard = OperatorKeyboard;
exports.OperatorKeyboard = OperatorKeyboard = __decorate([
    (0, common_1.Injectable)()
], OperatorKeyboard);
//# sourceMappingURL=operator.keyboard.js.map
import { Injectable } from '@nestjs/common';
import { Markup } from 'telegraf';

@Injectable()
export class OperatorKeyboard {
  
  // ============== ASOSIY OPERATOR PANELI ==============
  getOperatorMainKeyboard() {
    return Markup.keyboard([
      ['📋 Leadlar', '📊 Mening statistikam'],
      ['📄 Qoidalar', '📞 Yordam'],
      ['⬅️ Orqaga']
    ]).resize();
  }

  // ============== LEADLAR ICHKI MENYUSI ==============
  getLeadsMenuKeyboard() {
    return Markup.keyboard([
      ['🔥 HOT leadlar', '🌤 WARM leadlar'],
      ['❄️ COLD leadlar', '✅ Yopilganlar'],
      ['⬅️ Orqaga']
    ]).resize();
  }

  // ============== LEAD STATUS TUGMALARI ==============
  getLeadStatusKeyboard(leadId: number) {
    return Markup.inlineKeyboard([
      [
        Markup.button.callback('✅ Yopildi', `close_${leadId}`),
        Markup.button.callback('⏳ Keyinroq', `later_${leadId}`)
      ],
      [
        Markup.button.callback('✖ Rad etildi', `reject_${leadId}`),
        Markup.button.callback('📞 Qo\'ng\'iroq', `call_${leadId}`)
      ]
    ]);
  }

  // ============== LEAD FILTER TUGMALARI ==============
  getLeadFilterKeyboard() {
    return Markup.inlineKeyboard([
      [
        Markup.button.callback('🔥 HOT', 'filter_hot'),
        Markup.button.callback('🌤 WARM', 'filter_warm'),
        Markup.button.callback('❄️ COLD', 'filter_cold')
      ],
      [
        Markup.button.callback('✅ Yopilgan', 'filter_closed'),
        Markup.button.callback('✖ Rad etilgan', 'filter_rejected')
      ],
      [
        Markup.button.callback('📋 Hammasi', 'filter_all')
      ]
    ]);
  }

  // ============== LEAD PAGINATION ==============
  getPaginationKeyboard(currentPage: number, totalPages: number) {
    const buttons = [];
    
    if (currentPage > 1) {
      buttons.push(Markup.button.callback('⬅️', `page_${currentPage - 1}`));
    }
    
    buttons.push(Markup.button.callback(`${currentPage}/${totalPages}`, 'current'));
    
    if (currentPage < totalPages) {
      buttons.push(Markup.button.callback('➡️', `page_${currentPage + 1}`));
    }
    
    return Markup.inlineKeyboard([buttons]);
  }

  // ============== MIJOZ BILAN BOG'LANISH ==============
  getContactKeyboard(phone: string, carPlate: string) {
    return Markup.inlineKeyboard([
      [
        Markup.button.callback('📞 Telefon qilish', `call_${phone}`),
        Markup.button.url('💬 Xabar yozish', `https://t.me/+${phone}`)
      ],
      [
        Markup.button.callback('✅ Lead yopildi', `close_lead`),
        Markup.button.callback('⏳ Eslatma', `remind_${carPlate}`)
      ]
    ]);
  }
}
import { Injectable } from '@nestjs/common';
import { Markup } from 'telegraf';

@Injectable()
export class AdminKeyboard {
  
  // ============== ASOSIY ADMIN PANEL ==============
  getAdminMainKeyboard() {
    return Markup.keyboard([
      ['📊 Statistika', '👥 Foydalanuvchilar'],
      ['🚗 Avtomobillar', '📋 Leadlar'],
      ['💰 Moliya', '📊 Hisobotlar'],
      ['⚙️ Sozlamalar', '⬅️ Orqaga']
    ]).resize();
  }

  // ============== STATISTIKA BO'LIMI ==============
  getStatsKeyboard() {
    return Markup.keyboard([
      ['📊 Bugun', '📆 Shu oy'],
      ['📈 Yillik', '🏆 Reyting'],
      ['📉 Lead statistikasi', '📊 KPI statistikasi'],
      ['⬅️ Orqaga']
    ]).resize();
  }

  // ============== FOYDALANUVCHILAR BO'LIMI ==============
  getUserManagementKeyboard() {
    return Markup.keyboard([
      ['👥 Barcha userlar', '➕ Operator qo\'shish'],
      ['✖️ Operator o\'chirish', '👑 Admin qo\'shish'],
      ['📋 Rol o\'zgartirish', '⬅️ Orqaga']
    ]).resize();
  }

  // ============== LEADLAR BO'LIMI ==============
  getLeadManagementKeyboard() {
    return Markup.keyboard([
      ['🔥 HOT leadlar', '🌤 WARM leadlar'],
      ['❄️ COLD leadlar', '✅ Yopilgan leadlar'],
      ['📊 Lead hisobot', '📤 Lead taqsimlash'],
      ['⬅️ Orqaga']
    ]).resize();
  }

  // ============== MOLIYA BO'LIMI ==============
  getFinanceKeyboard() {
    return Markup.keyboard([
      ['💰 To\'lovlar', '💳 KPI hisoblash'],
      ['📊 Oylik moliya', '📈 Daromad'],
      ['📥 Excel export', '⬅️ Orqaga']
    ]).resize();
  }

  // ============== HISOBOTLAR BO'LIMI ==============
  getReportsKeyboard() {
    return Markup.keyboard([
      ['📊 Operator hisoboti', '📋 Lead hisoboti'],
      ['🚗 Avtomobil hisoboti', '💰 Moliya hisoboti'],
      ['📥 Excel export', '⬅️ Orqaga']
    ]).resize();
  }

  // ============== SOZLAMALAR BO'LIMI ==============
  getSettingsKeyboard() {
    return Markup.keyboard([
      ['⚙️ KPI sozlamalari', '🔔 Bildirishnomalar'],
      ['🕒 Ish vaqti', '📝 Qoidalar'],
      ['💾 Backup', '⬅️ Orqaga']
    ]).resize();
  }

  //! ============== AVTOMOBILLAR BO'LIMI (YANGI) ==============
  getCarsKeyboard() {
    return Markup.keyboard([
      ['🚗 Barcha avtomobillar', '➕ Avtomobil qo\'shish'],
      ['📋 Sug\'urta muddati tugaydiganlar', '📊 Avtomobil statistikasi'],
      ['🚙 Sug\'urtalar', '⬅️ Orqaga']
    ]).resize();
  }

  //! ============== SUG'URTA BO'LIMI (YANGI) ==============
  getInsuranceKeyboard() {
    return Markup.keyboard([
      ['📋 Aktiv sug\'urtalar', '⚠️ Muddat tugaydiganlar'],
      ['❌ Muddati o\'tganlar', '📊 Sug\'urta statistikasi'],
      ['📥 Excel export', '⬅️ Orqaga']
    ]).resize();
  }

  // ============== INLINE KEYBOARDS ==============
  
  // Sana tanlash uchun
  getDateKeyboard(days: number = 7) {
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
        Markup.button.callback(
          `📅 ${formattedDate}`,
          `stats_${date.toISOString().split('T')[0]}`
        )
      ]);
    }
    
    return Markup.inlineKeyboard(buttons);
  }

  // Rol o'zgartirish uchun
  getUserRoleKeyboard() {
    return Markup.inlineKeyboard([
      [
        Markup.button.callback('📋 Registrar', 'role_registrar'),
        Markup.button.callback('🎮 Operator', 'role_operator')
      ],
      [
        Markup.button.callback('👑 Admin', 'role_admin'),
        Markup.button.callback('❌ Bekor qilish', 'role_cancel')
      ]
    ]);
  }

  // Export formatlari uchun
  getExportKeyboard() {
    return Markup.inlineKeyboard([
      [
        Markup.button.callback('📅 Kunlik', 'export_daily'),
        Markup.button.callback('📆 Oylik', 'export_monthly')
      ],
      [
        Markup.button.callback('📊 To\'liq', 'export_all'),
        Markup.button.callback('📥 Excel', 'export_excel')
      ]
    ]);
  }

  // To'lov tasdiqlash uchun
  getPaymentConfirmKeyboard(paymentId: number) {
    return Markup.inlineKeyboard([
      [
        Markup.button.callback('✅ Tasdiqlash', `pay_confirm_${paymentId}`),
        Markup.button.callback('❌ Bekor qilish', `pay_cancel_${paymentId}`)
      ]
    ]);
  }

  // Operator amallari uchun
  getOperatorActionKeyboard(operatorId: number) {
    return Markup.inlineKeyboard([
      [
        Markup.button.callback('📊 Statistika', `op_stats_${operatorId}`),
        Markup.button.callback('💰 To\'lov', `op_pay_${operatorId}`)
      ],
      [
        Markup.button.callback('✖️ O\'chirish', `op_delete_${operatorId}`),
        Markup.button.callback('📋 Leadlari', `op_leads_${operatorId}`)
      ]
    ]);
  }

  // Lead taqsimlash uchun
  getLeadAssignKeyboard(leadId: number, operators: any[]) {
    const buttons = [];
    for (const op of operators.slice(0, 3)) {
      buttons.push(
        Markup.button.callback(`👤 ${op.name}`, `assign_${leadId}_${op.id}`)
      );
    }
    return Markup.inlineKeyboard([
      buttons,
      [Markup.button.callback('⬅️ Orqaga', `cancel_${leadId}`)]
    ]);
  }
}
import { Injectable, UseGuards } from '@nestjs/common';
import { Ctx, Start, Update, Hears, Action, On } from 'nestjs-telegraf';
import { BotService } from './bot.service';
import { MainKeyboard } from './keyboards/main.keyboard';
import { AdminKeyboard } from './keyboards/admin.keyboard';
import { OperatorKeyboard } from './keyboards/operator.keyboard';
import { RegistrarGuard } from './guards/registrar.guard';
import { AdminGuard } from './guards/admin.guard';
import { OperatorGuard } from './guards/operator.guard';
import { SceneContext } from './scenes/scane-contestx.interface';
import { SCENES } from '../../common/constants/bot.constants';
import { LeadService } from '../lead/lead.service';
import { UserService } from '../user/user.service';
import { CarService } from '../car/car.service';
import { KpiService } from '../kpi/kpi.service';
import { InsuranceService } from '../insurance/insurance.service';
import { Markup } from 'telegraf';
import { DateUtil } from '../../common/utils/date.util';

@Update()
@Injectable()
export class BotUpdate {
  constructor(
    private botService: BotService,
    private mainKeyboard: MainKeyboard,
    private adminKeyboard: AdminKeyboard,
    private operatorKeyboard: OperatorKeyboard,
    private leadService: LeadService,
    private userService: UserService,
    private carService: CarService,
    private kpiService: KpiService,
    private insuranceService: InsuranceService,
  ) {}

  //! ============== START ==============
  @Start()
  async onStart(@Ctx() ctx: SceneContext) {
    try {
      const user = await this.botService.findOrCreateUser(ctx.from);
      
      // Navigatsiya uchun session ni tozalash
      ctx.session = { currentMenu: 'main' };
      
      let welcomeMessage = `👋 Xush kelibsiz, ${ctx.from.first_name}!\n\n`;
      
      if (user.role === 'admin') {
        welcomeMessage += '👑 Siz admin sifatida tizimga kirdingiz.\nBarcha maʼlumotlarni boshqarishingiz mumkin.';
      } else if (user.role === 'operator') {
        welcomeMessage += '🎮 Siz operator sifatida tizimga kirdingiz.\nLeadlar bilan ishlashingiz mumkin.';
      } else {
        welcomeMessage += '📋 Siz registrar sifatida tizimga kirdingiz.\nAvtomobil qoʻshishingiz mumkin.';
      }
      
      await ctx.replyWithHTML(welcomeMessage, this.mainKeyboard.getMainKeyboard(user.role));
    } catch (error) {
      console.error('Start xatosi:', error);
      await ctx.reply('❌ Xatolik yuz berdi. Iltimos qaytadan urinib koʻring.');
    }
  }

  //! ============== REGISTRATOR UCHUN ==============
  @Hears('🚗 Avtomobil qo\'shish')
  @UseGuards(RegistrarGuard)
  async onAddCar(@Ctx() ctx: SceneContext) {
    try {
      console.log('🚗 Avtomobil qoʻshish bosildi');
      if (!ctx.scene) {
        await ctx.reply('❌ Scene tizimi ishlamayapti. Administratorga murojaat qiling.');
        return;
      }
      await ctx.scene.enter(SCENES.addCar);
    } catch (error) {
      console.error('AddCar xatosi:', error);
      await ctx.reply('❌ Avtomobil qoʻshishda xatolik yuz berdi.');
    }
  }

  @Hears('🏠 Mening natijam')
  async onMyStats(@Ctx() ctx: SceneContext) {
    try {
      const user = await this.botService.findOrCreateUser(ctx.from);
      const todayStats = await this.kpiService.getTodayStats(user.id);
      const monthStats = await this.kpiService.getMonthStats(user.id);
      
      await ctx.replyWithHTML(
        `🏠 <b>MENING NATIJAM</b>\n\n` +
        `📅 <b>BUGUN:</b> ${todayStats.count} ta | ${todayStats.total.toLocaleString()} soʻm\n` +
        `📆 <b>BU OY:</b> ${monthStats.count} ta | ${monthStats.total.toLocaleString()} soʻm`
      );
    } catch (error) {
      console.error('MyStats xatosi:', error);
      await ctx.reply('❌ Statistikani koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📄 Qoidalar')
  async onRules(@Ctx() ctx: SceneContext) {
    try {
      await ctx.replyWithHTML(this.botService.getRules());
    } catch (error) {
      console.error('Rules xatosi:', error);
      await ctx.reply('❌ Qoidalarni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📞 Yordam')
  async onHelp(@Ctx() ctx: SceneContext) {
    try {
      await ctx.replyWithHTML(
        '📞 <b>YORDAM</b>\n\n' +
        '❓ Savol yoki muammo boʻlsa, administratorga murojaat qiling:\n' +
        '👤 Admin: @admin\n' +
        '⏰ Ish vaqti: 09:00 - 18:00'
      );
    } catch (error) {
      console.error('Help xatosi:', error);
      await ctx.reply('❌ Yordamni koʻrishda xatolik yuz berdi.');
    }
  }

  //! ============== OPERATOR UCHUN ==============
  @Hears('📋 Leadlar')
  @UseGuards(OperatorGuard)
  async onLeads(@Ctx() ctx: SceneContext) {
    try {
      const user = await this.botService.findOrCreateUser(ctx.from);
      ctx.session.currentMenu = 'operator_leads';
      
      const hotCount = await this.leadService.getHotLeadsCount(user.id);
      const warmCount = await this.leadService.getWarmLeadsCount(user.id);
      const coldCount = await this.leadService.getColdLeadsCount(user.id);
      
      await ctx.replyWithHTML(
        `📋 <b>LEADLAR PANELI</b>\n\n` +
        `🔥 HOT: ${hotCount} ta\n` +
        `🌤 WARM: ${warmCount} ta\n` +
        `❄️ COLD: ${coldCount} ta\n\n` +
        `Quyidagi boʻlimlardan birini tanlang:`,
        this.operatorKeyboard.getLeadsMenuKeyboard()
      );
    } catch (error) {
      console.error('Leads xatosi:', error);
      await ctx.reply('❌ Leadlarni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('🔥 HOT leadlar')
  @UseGuards(OperatorGuard)
  async onHotLeads(@Ctx() ctx: SceneContext) {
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
        await ctx.reply(`🚗 ${lead.car?.plateNumber} uchun amal:`, 
          this.operatorKeyboard.getLeadStatusKeyboard(lead.id));
      }
    } catch (error) {
      console.error('HotLeads xatosi:', error);
      await ctx.reply('❌ Hot leadlarni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('🌤 WARM leadlar')
  @UseGuards(OperatorGuard)
  async onWarmLeads(@Ctx() ctx: SceneContext) {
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
    } catch (error) {
      console.error('WarmLeads xatosi:', error);
      await ctx.reply('❌ Warm leadlarni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('❄️ COLD leadlar')
  @UseGuards(OperatorGuard)
  async onColdLeads(@Ctx() ctx: SceneContext) {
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
    } catch (error) {
      console.error('ColdLeads xatosi:', error);
      await ctx.reply('❌ Cold leadlarni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('✅ Yopilganlar')
  @UseGuards(OperatorGuard)
  async onClosedLeads(@Ctx() ctx: SceneContext) {
    try {
      const user = await this.botService.findOrCreateUser(ctx.from);
      const stats = await this.leadService.getOperatorStats(user.id);
      await ctx.replyWithHTML(
        `✅ <b>YOPILGAN LEADLAR</b>\n\n` +
        `📊 BUGUN: ${stats.today.closed} ta\n` +
        `📊 BU OY: ${stats.month.closed} ta\n` +
        `📊 JAMI: ${stats.total.closed} ta\n\n` +
        `📈 Konversiya: ${stats.performance.conversionRate}%`
      );
    } catch (error) {
      console.error('ClosedLeads xatosi:', error);
      await ctx.reply('❌ Yopilgan leadlarni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📊 Mening statistikam')
  @UseGuards(OperatorGuard)
  async onOperatorStats(@Ctx() ctx: SceneContext) {
    try {
      const user = await this.botService.findOrCreateUser(ctx.from);
      const stats = await this.leadService.getOperatorStats(user.id);
      await ctx.replyWithHTML(
        `📊 <b>SHAXSIY STATISTIKA</b>\n\n` +
        `📋 JAMI: HOT ${stats.total.hot}, WARM ${stats.total.warm}, COLD ${stats.total.cold}\n` +
        `📅 BUGUN: ${stats.today.closed} ta yopilgan\n` +
        `📆 BU OY: ${stats.month.closed} ta yopilgan\n` +
        `📈 Konversiya: ${stats.performance.conversionRate}%`
      );
    } catch (error) {
      console.error('OperatorStats xatosi:', error);
      await ctx.reply('❌ Statistikani koʻrishda xatolik yuz berdi.');
    }
  }

  //! ============== ADMIN UCHUN ==============
  @Hears('👑 Admin panel')
  @UseGuards(AdminGuard)
  async onAdminPanel(@Ctx() ctx: SceneContext) {
    try {
      ctx.session.currentMenu = 'admin';
      await ctx.replyWithHTML(
        '👑 <b>ADMIN PANEL</b>\n\nQuyidagi boʻlimlardan birini tanlang:',
        this.adminKeyboard.getAdminMainKeyboard()
      );
    } catch (error) {
      console.error('Admin panel xatosi:', error);
      await ctx.reply('❌ Admin panelni ochishda xatolik yuz berdi.');
    }
  }

  // Statistika bo'limi
  @Hears('📊 Statistika')
  @UseGuards(AdminGuard)
  async onStats(@Ctx() ctx: SceneContext) {
    try {
      ctx.session.currentMenu = 'stats';
      await ctx.replyWithHTML(
        '📊 <b>STATISTIKA BOʻLIMI</b>\n\nTanlang:',
        this.adminKeyboard.getStatsKeyboard()
      );
    } catch (error) {
      console.error('Stats xatosi:', error);
      await ctx.reply('❌ Statistika boʻlimini ochishda xatolik yuz berdi.');
    }
  }

  @Hears('📊 Bugun')
  @UseGuards(AdminGuard)
  async onTodayStats(@Ctx() ctx: SceneContext) {
    try {
      const users = await this.userService.getActiveUsersCount();
      const cars = await this.carService.getTodayCount();
      const leads = await this.leadService.getTodayCount();
      const kpi = await this.kpiService.getTodayTotal();
      await ctx.replyWithHTML(
        `📊 <b>BUGUNGI STATISTIKA</b>\n\n` +
        `👥 Faol userlar: ${users} ta\n` +
        `🚗 Avtomobillar: ${cars} ta\n` +
        `📋 Leadlar: ${leads} ta\n` +
        `💰 KPI: ${kpi.toLocaleString()} soʻm`
      );
    } catch (error) {
      console.error('TodayStats xatosi:', error);
      await ctx.reply('❌ Bugungi statistikani koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📆 Shu oy')
  @UseGuards(AdminGuard)
  async onMonthStats(@Ctx() ctx: SceneContext) {
    try {
      const cars = await this.carService.getMonthCount();
      const leads = await this.leadService.getMonthCount();
      const kpi = await this.kpiService.getMonthTotal();
      const top = await this.leadService.getTopOperator();
      await ctx.replyWithHTML(
        `📆 <b>OYLIK STATISTIKA</b>\n\n` +
        `🚗 Avtomobillar: ${cars} ta\n` +
        `📋 Leadlar: ${leads} ta\n` +
        `💰 Jami KPI: ${kpi.toLocaleString()} soʻm\n\n` +
        `🏆 <b>ENG YAXSHI OPERATOR</b>\n` +
        `👤 ${top.name}\n` +
        `📊 ${top.leads} ta lead, ${top.amount.toLocaleString()} soʻm`
      );
    } catch (error) {
      console.error('MonthStats xatosi:', error);
      await ctx.reply('❌ Oylik statistikani koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📈 Yillik')
  @UseGuards(AdminGuard)
  async onYearStats(@Ctx() ctx: SceneContext) {
    try {
      const yearStats = await this.kpiService.getYearStats();
      
      let message = '📈 <b>YILLIK STATISTIKA</b>\n\n';
      
      if (yearStats.total > 0) {
        message += `📊 Jami KPI: ${yearStats.amount.toLocaleString()} soʻm\n`;
        message += `📋 Registrar: ${yearStats.byType.registrar} ta\n`;
        message += `🎮 Operator: ${yearStats.byType.operator} ta\n\n`;
        
        message += '<b>Oylar boʻyicha:</b>\n';
        yearStats.monthly.forEach((m: any) => {
          if (m.count > 0) {
            message += `   ${m.monthName}: ${m.count} ta (${m.amount.toLocaleString()} soʻm)\n`;
          }
        });
      } else {
        message += yearStats.message || 'Yillik maʼlumotlar mavjud emas';
      }
      
      await ctx.replyWithHTML(message);
    } catch (error) {
      console.error('YearStats xatosi:', error);
      await ctx.reply('❌ Yillik statistikani koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('🏆 Reyting')
  @UseGuards(AdminGuard)
  async onRating(@Ctx() ctx: SceneContext) {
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
        operatorRating.slice(0, 5).forEach((r: any, i: number) => {
          const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i+1}.`;
          message += `${medal} <b>${r.name || 'Nomaʼlum'}</b>\n`;
          message += `   📊 ${r.closedLeads || 0} ta lead | 💰 ${(r.totalEarned || 0).toLocaleString()} soʻm\n`;
          if (r.conversionRate) message += `   📈 Konversiya: ${r.conversionRate}%\n`;
        });
        message += '\n';
      }
      
      if (registratorRating && registratorRating.length > 0) {
        message += '<b>📋 REGISTRATORLAR:</b>\n';
        registratorRating.slice(0, 5).forEach((r: any, i: number) => {
          const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i+1}.`;
          message += `${medal} <b>${r.name || 'Nomaʼlum'}</b>\n`;
          message += `   🚗 ${r.carsAdded || 0} ta avtomobil | 💰 ${(r.totalEarned || 0).toLocaleString()} soʻm\n`;
        });
      }
      
      await ctx.replyWithHTML(message);
    } catch (error) {
      console.error('Rating xatosi:', error);
      await ctx.reply('❌ Reytingni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📉 Lead statistikasi')
  @UseGuards(AdminGuard)
  async onLeadStats(@Ctx() ctx: SceneContext) {
    try {
      const [daily, weekly, monthly, yearly] = await Promise.all([
        this.leadService.getLeadAnalytics('day').catch(() => null),
        this.leadService.getLeadAnalytics('week').catch(() => null),
        this.leadService.getLeadAnalytics('month').catch(() => null),
        this.leadService.getLeadAnalytics('year').catch(() => null)
      ]);
      
      let message = '📊 <b>LEAD STATISTIKASI</b>\n\n';
      
      // Kunlik
      message += '<b>📅 KUNLIK:</b>\n';
      if (daily && daily.total > 0) {
        message += `   Jami: ${daily.total} ta\n`;
        message += `   🔥 HOT: ${daily.byType?.hot || 0} ta\n`;
        message += `   🌤 WARM: ${daily.byType?.warm || 0} ta\n`;
        message += `   ❄️ COLD: ${daily.byType?.cold || 0} ta\n`;
        message += `   ✅ Yopilgan: ${daily.byStatus?.closed || 0} ta\n`;
        message += `   📈 Konversiya: ${daily.conversion || 0}%\n`;
      } else {
        message += `   ${daily?.message || 'Bugungi kun uchun lead maʼlumotlari mavjud emas'}\n`;
      }
      message += '\n';
      
      // Haftalik
      message += '<b>📆 HAFTALIK:</b>\n';
      if (weekly && weekly.total > 0) {
        message += `   Jami: ${weekly.total} ta\n`;
        message += `   ✅ Yopilgan: ${weekly.byStatus?.closed || 0} ta\n`;
      } else {
        message += `   ${weekly?.message || 'Oxirgi 7 kun uchun lead maʼlumotlari mavjud emas'}\n`;
      }
      message += '\n';
      
      // Oylik
      message += '<b>📊 OYLIK:</b>\n';
      if (monthly && monthly.total > 0) {
        message += `   Jami: ${monthly.total} ta\n`;
        message += `   🔥 HOT: ${monthly.byType?.hot || 0} ta\n`;
        message += `   🌤 WARM: ${monthly.byType?.warm || 0} ta\n`;
        message += `   ❄️ COLD: ${monthly.byType?.cold || 0} ta\n`;
        message += `   ✅ Yopilgan: ${monthly.byStatus?.closed || 0} ta\n`;
        message += `   📈 Konversiya: ${monthly.conversion || 0}%\n`;
      } else {
        message += `   ${monthly?.message || 'Bu oy uchun lead maʼlumotlari mavjud emas'}\n`;
      }
      message += '\n';
      
      // Yillik
      message += '<b>📈 YILLIK:</b>\n';
      if (yearly && yearly.total > 0) {
        message += `   Jami: ${yearly.total} ta\n`;
        message += `   🔥 HOT: ${yearly.byType?.hot || 0} ta\n`;
        message += `   🌤 WARM: ${yearly.byType?.warm || 0} ta\n`;
        message += `   ❄️ COLD: ${yearly.byType?.cold || 0} ta\n`;
        message += `   ✅ Yopilgan: ${yearly.byStatus?.closed || 0} ta\n`;
        message += `   📈 Konversiya: ${yearly.conversion || 0}%\n`;
        
        if (yearly.monthly && yearly.monthly.some((m: any) => m.total > 0)) {
          message += '\n<b>Oylar boʻyicha:</b>\n';
          yearly.monthly.forEach((m: any) => {
            if (m.total > 0) {
              message += `   ${m.monthName}: ${m.total} ta (${m.closed} ta yopilgan)\n`;
            }
          });
        }
      } else {
        message += `   ${yearly?.message || `${new Date().getFullYear()} yil uchun lead maʼlumotlari mavjud emas`}\n`;
      }
      
      await ctx.replyWithHTML(message);
    } catch (error) {
      console.error('LeadStats xatosi:', error);
      await ctx.reply('❌ Lead statistikasini koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📊 KPI statistikasi')
  @UseGuards(AdminGuard)
  async onKpiStats(@Ctx() ctx: SceneContext) {
    try {
      const [daily, weekly, monthly, yearly] = await Promise.all([
        this.kpiService.getKpiStats('day').catch(() => null),
        this.kpiService.getKpiStats('week').catch(() => null),
        this.kpiService.getKpiStats('month').catch(() => null),
        this.kpiService.getYearStats().catch(() => null)
      ]);
      
      let message = '💰 <b>KPI STATISTIKASI</b>\n\n';
      
      // Kunlik
      message += '<b>📅 KUNLIK:</b>\n';
      if (daily && daily.total > 0) {
        message += `   Jami: ${daily.total} ta\n`;
        message += `   Summa: ${daily.amount.toLocaleString()} soʻm\n`;
      } else {
        message += `   ${daily?.message || 'Bugungi kun uchun KPI maʼlumotlari mavjud emas'}\n`;
      }
      message += '\n';
      
      // Haftalik
      message += '<b>📆 HAFTALIK:</b>\n';
      if (weekly && weekly.total > 0) {
        message += `   Jami: ${weekly.total} ta\n`;
        message += `   Summa: ${weekly.amount.toLocaleString()} soʻm\n`;
      } else {
        message += `   ${weekly?.message || 'Oxirgi 7 kun uchun KPI maʼlumotlari mavjud emas'}\n`;
      }
      message += '\n';
      
      // Oylik
      message += '<b>📊 OYLIK:</b>\n';
      if (monthly && monthly.total > 0) {
        message += `   Jami: ${monthly.total} ta\n`;
        message += `   Summa: ${monthly.amount.toLocaleString()} soʻm\n`;
        message += `   📋 Registrar: ${monthly.byType?.registrar || 0} ta\n`;
        message += `   🎮 Operator: ${monthly.byType?.operator || 0} ta\n`;
      } else {
        message += `   ${monthly?.message || 'Bu oy uchun KPI maʼlumotlari mavjud emas'}\n`;
      }
      message += '\n';
      
      // Yillik
      message += '<b>📈 YILLIK:</b>\n';
      if (yearly && yearly.total > 0) {
        message += `   Jami: ${yearly.total} ta\n`;
        message += `   Summa: ${yearly.amount.toLocaleString()} soʻm\n`;
        message += `   📋 Registrar: ${yearly.byType?.registrar || 0} ta\n`;
        message += `   🎮 Operator: ${yearly.byType?.operator || 0} ta\n\n`;
        
        if (yearly.monthly && yearly.monthly.some((m: any) => m.count > 0)) {
          message += '<b>Oylar boʻyicha:</b>\n';
          yearly.monthly.forEach((m: any) => {
            if (m.count > 0) {
              message += `   ${m.monthName}: ${m.count} ta (${m.amount.toLocaleString()} soʻm)\n`;
            }
          });
        }
      } else {
        message += `   ${yearly?.message || `${new Date().getFullYear()} yil uchun KPI maʼlumotlari mavjud emas`}\n`;
      }
      
      await ctx.replyWithHTML(message);
    } catch (error) {
      console.error('KpiStats xatosi:', error);
      await ctx.reply('❌ KPI statistikasini koʻrishda xatolik yuz berdi.');
    }
  }

  //! ============== FOYDALANUVCHILAR BO'LIMI ==============
  @Hears('👥 Foydalanuvchilar')
  @UseGuards(AdminGuard)
  async onUsers(@Ctx() ctx: SceneContext) {
    try {
      ctx.session.currentMenu = 'users';
      await ctx.replyWithHTML(
        '👥 <b>FOYDALANUVCHILAR BOʻLIMI</b>\n\nTanlang:',
        this.adminKeyboard.getUserManagementKeyboard()
      );
    } catch (error) {
      console.error('Users xatosi:', error);
      await ctx.reply('❌ Foydalanuvchilar boʻlimini ochishda xatolik yuz berdi.');
    }
  }

  @Hears('👥 Barcha userlar')
  @UseGuards(AdminGuard)
  async onAllUsers(@Ctx() ctx: SceneContext) {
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
    } catch (error) {
      console.error('AllUsers xatosi:', error);
      await ctx.reply('❌ Userlar roʻyxatini koʻrishda xatolik yuz berdi.');
    }
  }

  // ============== OPERATOR QO'SHISH ==============
  @Hears('➕ Operator qo\'shish')
  @UseGuards(AdminGuard)
  async onAddOperator(@Ctx() ctx: SceneContext) {
    try {
      await ctx.reply(
        '➕ <b>OPERATOR QO\'SHISH</b>\n\n' +
        'Operator qilmoqchi bo\'lgan foydalanuvchining Telegram ID sini yuboring.\n\n' +
        'Masalan: <code>123456789</code>\n\n' +
        '<i>Foydalanuvchi avval botga /start yozgan bo\'lishi kerak!</i>',
        { parse_mode: 'HTML' }
      );
      
      ctx.session = { waitingFor: 'operator_add' };
    } catch (error) {
      console.error('AddOperator xatosi:', error);
      await ctx.reply('❌ Operator qo\'shishda xatolik yuz berdi.');
    }
  }

  // ============== OPERATOR O'CHIRISH ==============
  @Hears('✖️ Operator o\'chirish')
  @UseGuards(AdminGuard)
  async onDeleteOperator(@Ctx() ctx: SceneContext) {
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
          Markup.button.callback(
            `❌ ${op.firstName || op.username}`, 
            `delete_operator_${op.telegramId}`
          )
        ]);
      });
      
      await ctx.replyWithHTML(message);
      await ctx.reply('O\'chirmoqchi bo\'lgan operatorni tanlang:', {
        reply_markup: { inline_keyboard: buttons }
      });
    } catch (error) {
      console.error('DeleteOperator xatosi:', error);
      await ctx.reply('❌ Operator oʻchirishda xatolik yuz berdi.');
    }
  }

  // ============== ADMIN QO'SHISH ==============
  @Hears('👑 Admin qo\'shish')
  @UseGuards(AdminGuard)
  async onAddAdmin(@Ctx() ctx: SceneContext) {
    try {
      await ctx.reply(
        '👑 <b>ADMIN QO\'SHISH</b>\n\n' +
        'Admin qilmoqchi bo\'lgan foydalanuvchining Telegram ID sini yuboring.\n\n' +
        'Masalan: <code>123456789</code>\n\n' +
        '<i>Foydalanuvchi avval botga /start yozgan bo\'lishi kerak!</i>',
        { parse_mode: 'HTML' }
      );
      
      ctx.session = { waitingFor: 'admin_add' };
    } catch (error) {
      console.error('AddAdmin xatosi:', error);
      await ctx.reply('❌ Admin qo\'shishda xatolik yuz berdi.');
    }
  }

  // ============== ADMIN O'CHIRISH ==============
  @Hears('✖️ Admin o\'chirish')
  @UseGuards(AdminGuard)
  async onDeleteAdmin(@Ctx() ctx: SceneContext) {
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
          Markup.button.callback(
            `❌ ${admin.firstName || admin.username}`, 
            `delete_admin_${admin.telegramId}`
          )
        ]);
      });
      
      await ctx.replyWithHTML(message);
      await ctx.reply('O\'chirmoqchi bo\'lgan adminni tanlang:', {
        reply_markup: { inline_keyboard: buttons }
      });
    } catch (error) {
      console.error('DeleteAdmin xatosi:', error);
      await ctx.reply('❌ Admin oʻchirishda xatolik yuz berdi.');
    }
  }

  // ============== ROL O'ZGARTIRISH ==============
  @Hears('📋 Rol o\'zgartirish')
  @UseGuards(AdminGuard)
  async onChangeRole(@Ctx() ctx: SceneContext) {
    try {
      await ctx.reply(
        '📋 <b>ROL O\'ZGARTIRISH</b>\n\n' +
        'Rol o\'zgartirmoqchi bo\'lgan foydalanuvchining Telegram ID sini va yangi rolini yuboring.\n\n' +
        'Masalan: <code>123456789 operator</code>\n\n' +
        'Rollar: <code>registrar</code>, <code>operator</code>, <code>admin</code>',
        { parse_mode: 'HTML' }
      );
      
      ctx.session = { waitingFor: 'role_change' };
    } catch (error) {
      console.error('ChangeRole xatosi:', error);
      await ctx.reply('❌ Rol oʻzgartirishda xatolik yuz berdi.');
    }
  }

  // ============== TEKST XABARLARNI QABUL QILISH ==============
  @On('text')
  async onText(@Ctx() ctx: SceneContext) {
    try {
      // Xavfsizlik tekshiruvi - message va text mavjudligini tekshirish
      if (!ctx.message || !('text' in ctx.message)) {
        return; // Text bo'lmagan xabarlarni o'tkazib yuborish
      }
      
      const text = ctx.message.text;
      const session = ctx.session;
      
      // Agar session bo'lmasa yoki waitingFor bo'lmasa
      if (!session?.waitingFor) return;
      
      // Admin qo'shish
      if (session.waitingFor === 'admin_add') {
        const telegramId = text.trim();
        
        if (!/^\d+$/.test(telegramId)) {
          await ctx.reply('❌ Noto\'g\'ri format. Faqat raqam kiriting!');
          return;
        }
        
        const user = await this.userService.findByTelegramId(telegramId);
        
        if (!user) {
          await ctx.reply(
            '❌ Bu Telegram ID li foydalanuvchi topilmadi.\n' +
            'Foydalanuvchi avval botga /start yozishi kerak!'
          );
          ctx.session = {};
          return;
        }
        
        if (user.role === 'admin') {
          await ctx.reply('ℹ️ Bu foydalanuvchi allaqachon admin!');
        } else {
          await this.userService.updateRole(user.id, 'admin');
          await ctx.reply(
            `✅ ${user.firstName || user.username} muvaffaqiyatli admin qilindi!`
          );
        }
        
        ctx.session = {};
      }
      
      // Operator qo'shish
      else if (session.waitingFor === 'operator_add') {
        const telegramId = text.trim();
        
        if (!/^\d+$/.test(telegramId)) {
          await ctx.reply('❌ Noto\'g\'ri format. Faqat raqam kiriting!');
          return;
        }
        
        const user = await this.userService.findByTelegramId(telegramId);
        
        if (!user) {
          await ctx.reply(
            '❌ Bu Telegram ID li foydalanuvchi topilmadi.\n' +
            'Foydalanuvchi avval botga /start yozishi kerak!'
          );
          ctx.session = {};
          return;
        }
        
        if (user.role === 'operator') {
          await ctx.reply('ℹ️ Bu foydalanuvchi allaqachon operator!');
        } else {
          await this.userService.updateRole(user.id, 'operator');
          await ctx.reply(
            `✅ ${user.firstName || user.username} muvaffaqiyatli operator qilindi!`
          );
        }
        
        ctx.session = {};
      }
      
      // Rol o'zgartirish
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
          await ctx.reply(
            '❌ Bu Telegram ID li foydalanuvchi topilmadi.\n' +
            'Foydalanuvchi avval botga /start yozishi kerak!'
          );
          ctx.session = {};
          return;
        }
        
        await this.userService.updateRole(user.id, newRole);
        await ctx.reply(
          `✅ ${user.firstName || user.username} roli ${newRole} ga oʻzgartirildi!`
        );
        
        ctx.session = {};
      }
    } catch (error) {
      console.error('Text handler xatosi:', error);
    }
  }

  // ============== ADMIN O'CHIRISH CALLBACK ==============
  @Action(/^delete_admin_(\d+)$/)
  async onDeleteAdminCallback(@Ctx() ctx: SceneContext) {
    try {
      const telegramId = ctx.callbackQuery['data'].split('_')[2];
      const user = await this.userService.findByTelegramId(telegramId);
      
      if (!user) {
        await ctx.answerCbQuery('❌ Foydalanuvchi topilmadi');
        await ctx.deleteMessage();
        return;
      }
      
      // Adminlar soni 1 tadan kam bo'lmasligi kerak
      const adminCount = await this.userService.getCountByRole('admin');
      if (adminCount <= 1 && user.role === 'admin') {
        await ctx.answerCbQuery('❌ Kamida 1 ta admin bo\'lishi kerak!');
        return;
      }
      
      await this.userService.updateRole(user.id, 'registrar');
      await ctx.answerCbQuery('✅ Admin o\'chirildi');
      await ctx.editMessageText(
        `✅ ${user.firstName || user.username} adminlikdan olib tashlandi.`
      );
    } catch (error) {
      console.error('DeleteAdminCallback xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  // ============== OPERATOR O'CHIRISH CALLBACK ==============
  @Action(/^delete_operator_(\d+)$/)
  async onDeleteOperatorCallback(@Ctx() ctx: SceneContext) {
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
      await ctx.editMessageText(
        `✅ ${user.firstName || user.username} operatorlikdan olib tashlandi.`
      );
    } catch (error) {
      console.error('DeleteOperatorCallback xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  //! ============== AVTOMOBILLAR BO'LIMI ==============
  @Hears('🚗 Avtomobillar')
  @UseGuards(AdminGuard)
  async onCars(@Ctx() ctx: SceneContext) {
    try {
      ctx.session.currentMenu = 'cars';
      await ctx.replyWithHTML(
        '🚗 <b>AVTOMOBILLAR BOʻLIMI</b>\n\nQuyidagi boʻlimlardan birini tanlang:',
        this.adminKeyboard.getCarsKeyboard()
      );
    } catch (error) {
      console.error('Cars xatosi:', error);
      await ctx.reply('❌ Avtomobillar boʻlimini ochishda xatolik yuz berdi.');
    }
  }

  @Hears('🚗 Barcha avtomobillar')
  @UseGuards(AdminGuard)
  async onAllCars(@Ctx() ctx: SceneContext) {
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
    } catch (error) {
      console.error('AllCars xatosi:', error);
      await ctx.reply('❌ Avtomobillarni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('➕ Avtomobil qo\'shish')
  @UseGuards(AdminGuard)
  async onAddCarAdmin(@Ctx() ctx: SceneContext) {
    try {
      await ctx.scene.enter(SCENES.addCar);
    } catch (error) {
      console.error('AddCarAdmin xatosi:', error);
      await ctx.reply('❌ Avtomobil qoʻshishda xatolik yuz berdi.');
    }
  }

  @Hears('📋 Sug\'urta muddati tugaydiganlar')
  @UseGuards(AdminGuard)
  async onExpiringCars(@Ctx() ctx: SceneContext) {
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
          const daysLeft = DateUtil.daysRemaining(activeInsurance.endDate);
          const endDate = new Date(activeInsurance.endDate).toLocaleDateString('uz-UZ');
          
          message += `${index + 1}. <b>${car.plateNumber}</b>\n`;
          message += `   📞 ${car.ownerPhone}\n`;
          message += `   📅 Tugash sanasi: ${endDate}\n`;
          message += `   ⏳ ${daysLeft} kun qoldi\n\n`;
        }
      });
      
      await ctx.replyWithHTML(message);
    } catch (error) {
      console.error('ExpiringCars xatosi:', error);
      await ctx.reply('❌ Maʼlumotlarni olishda xatolik yuz berdi.');
    }
  }

  @Hears('📊 Avtomobil statistikasi')
  @UseGuards(AdminGuard)
  async onCarStats(@Ctx() ctx: SceneContext) {
    try {
      const stats = await this.carService.getCarStats();
      
      await ctx.replyWithHTML(
        `📊 <b>AVTOMOBIL STATISTIKASI</b>\n\n` +
        `🚗 Jami avtomobillar: ${stats.total} ta\n` +
        `✅ Aktiv sugʻurta: ${stats.active} ta\n` +
        `⚠️ 30 kunda tugaydigan: ${stats.expiring} ta\n` +
        `❌ Muddati oʻtgan: ${stats.expired} ta\n\n` +
        `📅 Bugun qoʻshilgan: ${stats.today} ta\n` +
        `📆 Shu oyda: ${stats.month} ta`
      );
    } catch (error) {
      console.error('CarStats xatosi:', error);
      await ctx.reply('❌ Statistikani olishda xatolik yuz berdi.');
    }
  }

  @Hears('🚙 Sug\'urtalar')
  @UseGuards(AdminGuard)
  async onInsurances(@Ctx() ctx: SceneContext) {
    try {
      ctx.session.currentMenu = 'insurances';
      await ctx.replyWithHTML(
        '📋 <b>SUGʻURTA BOʻLIMI</b>\n\nQuyidagi boʻlimlardan birini tanlang:',
        this.adminKeyboard.getInsuranceKeyboard()
      );
    } catch (error) {
      console.error('Insurances xatosi:', error);
      await ctx.reply('❌ Sugʻurta boʻlimini ochishda xatolik yuz berdi.');
    }
  }

  @Hears('📋 Aktiv sug\'urtalar')
  @UseGuards(AdminGuard)
  async onActiveInsurances(@Ctx() ctx: SceneContext) {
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
    } catch (error) {
      console.error('ActiveInsurances xatosi:', error);
      await ctx.reply('❌ Maʼlumotlarni olishda xatolik yuz berdi.');
    }
  }

  @Hears('❌ Muddati o\'tganlar')
  @UseGuards(AdminGuard)
  async onExpiredInsurances(@Ctx() ctx: SceneContext) {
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
    } catch (error) {
      console.error('ExpiredInsurances xatosi:', error);
      await ctx.reply('❌ Maʼlumotlarni olishda xatolik yuz berdi.');
    }
  }

  @Hears('📊 Sug\'urta statistikasi')
  @UseGuards(AdminGuard)
  async onInsuranceStats(@Ctx() ctx: SceneContext) {
    try {
      const stats = await this.insuranceService.getStats();
      
      await ctx.replyWithHTML(
        `📊 <b>SUGʻURTA STATISTIKASI</b>\n\n` +
        `✅ Aktiv: ${stats.active} ta\n` +
        `⚠️ 30 kunda tugaydigan: ${stats.expiring} ta\n` +
        `❌ Muddati oʻtgan: ${stats.expired} ta\n` +
        `🔄 Yangilangan: ${stats.renewed || 0} ta\n\n` +
        `📅 Shu oyda: ${stats.monthly || 0} ta`
      );
    } catch (error) {
      console.error('InsuranceStats xatosi:', error);
      await ctx.reply('❌ Statistikani olishda xatolik yuz berdi.');
    }
  }

  //! ============== LEADLAR (ADMIN) ==============
  @Hears('📋 Leadlar')
  @UseGuards(AdminGuard)
  async onAdminLeads(@Ctx() ctx: SceneContext) {
    try {
      ctx.session.currentMenu = 'leads';
      await ctx.replyWithHTML(
        '📋 <b>LEADLAR BOʻLIMI</b>\n\nTanlang:',
        this.adminKeyboard.getLeadManagementKeyboard()
      );
    } catch (error) {
      console.error('AdminLeads xatosi:', error);
      await ctx.reply('❌ Leadlar boʻlimini ochishda xatolik yuz berdi.');
    }
  }

  @Hears('📊 Lead hisobot')
  @UseGuards(AdminGuard)
  async onLeadReport(@Ctx() ctx: SceneContext) {
    try {
      const report = await this.leadService.getDailyReport();
      await ctx.replyWithHTML(
        `📊 <b>LEAD HISOBOTI</b>\n\n` +
        `📅 Sana: ${new Date(report.date).toLocaleDateString('uz-UZ')}\n` +
        `📋 Jami: ${report.totalLeads} ta\n` +
        `🔥 HOT: ${report.byType.hot} ta\n` +
        `🌤 WARM: ${report.byType.warm} ta\n` +
        `❄️ COLD: ${report.byType.cold} ta`
      );
    } catch (error) {
      console.error('LeadReport xatosi:', error);
      await ctx.reply('❌ Lead hisobotini koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📤 Lead taqsimlash')
  @UseGuards(AdminGuard)
  async onAssignLeads(@Ctx() ctx: SceneContext) {
    try {
      const assigned = await this.leadService.assignLeadsToOperators();
      await ctx.reply(`📤 ${assigned} ta lead operatorlarga taqsimlandi.`);
    } catch (error) {
      console.error('AssignLeads xatosi:', error);
      await ctx.reply('❌ Leadlarni taqsimlashda xatolik yuz berdi.');
    }
  }

  //! ============== MOLIYA BO'LIMI ==============
  @Hears('💰 Moliya')
  @UseGuards(AdminGuard)
  async onFinance(@Ctx() ctx: SceneContext) {
    try {
      ctx.session.currentMenu = 'finance';
      await ctx.replyWithHTML(
        '💰 <b>MOLIYA BOʻLIMI</b>\n\nQuyidagi boʻlimlardan birini tanlang:',
        this.adminKeyboard.getFinanceKeyboard()
      );
    } catch (error) {
      console.error('Finance xatosi:', error);
      await ctx.reply('❌ Moliya boʻlimini ochishda xatolik yuz berdi.');
    }
  }

  @Hears('💰 To\'lovlar')
  @UseGuards(AdminGuard)
  async onPayments(@Ctx() ctx: SceneContext) {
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
    } catch (error) {
      console.error('Payments xatosi:', error);
      await ctx.reply('❌ Toʻlovlarni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('💳 KPI hisoblash')
  @UseGuards(AdminGuard)
  async onCalculateKpi(@Ctx() ctx: SceneContext) {
    try {
      await ctx.reply('💳 KPI hisoblanmoqda...');
    } catch (error) {
      console.error('CalculateKpi xatosi:', error);
      await ctx.reply('❌ KPI hisoblashda xatolik yuz berdi.');
    }
  }

  @Hears('📊 Oylik moliya')
  @UseGuards(AdminGuard)
  async onMonthlyFinance(@Ctx() ctx: SceneContext) {
    try {
      const monthStats = await this.kpiService.getMonthTotal();
      await ctx.replyWithHTML(
        `📊 <b>OYLIK MOLIYA</b>\n\n` +
        `💰 Jami toʻlovlar: ${monthStats.toLocaleString()} soʻm`
      );
    } catch (error) {
      console.error('MonthlyFinance xatosi:', error);
      await ctx.reply('❌ Oylik moliyani koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📈 Daromad')
  @UseGuards(AdminGuard)
  async onIncome(@Ctx() ctx: SceneContext) {
    try {
      const yearStats = await this.kpiService.getYearStats();
      await ctx.replyWithHTML(
        `📈 <b>DAROMAD</b>\n\n` +
        `💰 Jami: ${yearStats.amount.toLocaleString()} soʻm`
      );
    } catch (error) {
      console.error('Income xatosi:', error);
      await ctx.reply('❌ Daromadni koʻrishda xatolik yuz berdi.');
    }
  }

  //! ============== HISOBOTLAR ==============
  @Hears('📊 Hisobotlar')
  @UseGuards(AdminGuard)
  async onReports(@Ctx() ctx: SceneContext) {
    try {
      ctx.session.currentMenu = 'reports';
      await ctx.replyWithHTML(
        '📊 <b>HISOBOTLAR BOʻLIMI</b>\n\nTanlang:',
        this.adminKeyboard.getReportsKeyboard()
      );
    } catch (error) {
      console.error('Reports xatosi:', error);
      await ctx.reply('❌ Hisobotlar boʻlimini ochishda xatolik yuz berdi.');
    }
  }

  @Hears('📊 Operator hisoboti')
  @UseGuards(AdminGuard)
  async onOperatorReport(@Ctx() ctx: SceneContext) {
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
    } catch (error) {
      console.error('OperatorReport xatosi:', error);
      await ctx.reply('❌ Operator hisobotini koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('📋 Lead hisoboti')
  @UseGuards(AdminGuard)
  async onLeadReportFull(@Ctx() ctx: SceneContext) {
    try {
      const leads = await this.leadService.exportLeads();
      await ctx.replyWithHTML(
        `📋 <b>LEAD HISOBOTI</b>\n\n` +
        `Jami leadlar: ${leads.length} ta\n` +
        `✅ Yopilgan: ${leads.filter(l => l.status === 'closed').length} ta\n` +
        `⏳ Yangi: ${leads.filter(l => l.status === 'new').length} ta`
      );
    } catch (error) {
      console.error('LeadReportFull xatosi:', error);
      await ctx.reply('❌ Lead hisobotini koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('🚗 Avtomobil hisoboti')
  @UseGuards(AdminGuard)
  async onCarReport(@Ctx() ctx: SceneContext) {
    try {
      const cars = await this.carService.findAll();
      await ctx.replyWithHTML(
        `🚗 <b>AVTOMOBIL HISOBOTI</b>\n\n` +
        `Jami avtomobillar: ${cars.length} ta`
      );
    } catch (error) {
      console.error('CarReport xatosi:', error);
      await ctx.reply('❌ Avtomobil hisobotini koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('💰 Moliya hisoboti')
  @UseGuards(AdminGuard)
  async onFinanceReport(@Ctx() ctx: SceneContext) {
    try {
      const yearStats = await this.kpiService.getYearStats();
      await ctx.replyWithHTML(
        `💰 <b>MOLIYA HISOBOTI</b>\n\n` +
        `Yillik daromad: ${yearStats.amount.toLocaleString()} soʻm`
      );
    } catch (error) {
      console.error('FinanceReport xatosi:', error);
      await ctx.reply('❌ Moliya hisobotini koʻrishda xatolik yuz berdi.');
    }
  }

  //! ============== SOZLAMALAR ==============
  @Hears('⚙️ Sozlamalar')
  @UseGuards(AdminGuard)
  async onSettings(@Ctx() ctx: SceneContext) {
    try {
      ctx.session.currentMenu = 'settings';
      await ctx.replyWithHTML(
        '⚙️ <b>SOZLAMALAR BOʻLIMI</b>\n\nTanlang:',
        this.adminKeyboard.getSettingsKeyboard()
      );
    } catch (error) {
      console.error('Settings xatosi:', error);
      await ctx.reply('❌ Sozlamalar boʻlimini ochishda xatolik yuz berdi.');
    }
  }

  @Hears('⚙️ KPI sozlamalari')
  @UseGuards(AdminGuard)
  async onKpiSettings(@Ctx() ctx: SceneContext) {
    try {
      await ctx.reply('⚙️ KPI sozlamalari: /kpi 2500 5000 7000');
    } catch (error) {
      console.error('KpiSettings xatosi:', error);
      await ctx.reply('❌ KPI sozlamalarini koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('🔔 Bildirishnomalar')
  @UseGuards(AdminGuard)
  async onNotifications(@Ctx() ctx: SceneContext) {
    try {
      await ctx.reply('🔔 Bildirishnomalar sozlamalari');
    } catch (error) {
      console.error('Notifications xatosi:', error);
      await ctx.reply('❌ Bildirishnomalarni koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('🕒 Ish vaqti')
  @UseGuards(AdminGuard)
  async onWorkTime(@Ctx() ctx: SceneContext) {
    try {
      await ctx.reply('🕒 Ish vaqti: 09:00 - 18:00');
    } catch (error) {
      console.error('WorkTime xatosi:', error);
      await ctx.reply('❌ Ish vaqtini koʻrishda xatolik yuz berdi.');
    }
  }

  @Hears('💾 Backup')
  @UseGuards(AdminGuard)
  async onBackup(@Ctx() ctx: SceneContext) {
    try {
      await ctx.reply('💾 Backup yaratilmoqda...');
    } catch (error) {
      console.error('Backup xatosi:', error);
      await ctx.reply('❌ Backup yaratishda xatolik yuz berdi.');
    }
  }

  //! ============== CALLBACKLAR ==============
  @Action(/^close_(\d+)$/)
  async onLeadClose(@Ctx() ctx: SceneContext) {
    try {
      const leadId = parseInt(ctx.callbackQuery['data'].split('_')[1]);
      const user = await this.botService.findOrCreateUser(ctx.from);
      await this.leadService.updateLeadStatus(leadId, 'closed', user.id);
      await ctx.answerCbQuery('✅ Lead yopildi');
      await ctx.editMessageText('Lead muvaffaqiyatli yopildi!');
    } catch (error) {
      console.error('LeadClose xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action(/^later_(\d+)$/)
  async onLeadLater(@Ctx() ctx: SceneContext) {
    try {
      const leadId = parseInt(ctx.callbackQuery['data'].split('_')[1]);
      const user = await this.botService.findOrCreateUser(ctx.from);
      await this.leadService.updateLeadStatus(leadId, 'postponed', user.id, 'Keyinroq qoʻngʻiroq qilish kerak');
      await ctx.answerCbQuery('⏳ Keyinroq eslatiladi');
      await ctx.editMessageText('Eslatma belgilandi!');
    } catch (error) {
      console.error('LeadLater xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action(/^reject_(\d+)$/)
  async onLeadReject(@Ctx() ctx: SceneContext) {
    try {
      const leadId = parseInt(ctx.callbackQuery['data'].split('_')[1]);
      const user = await this.botService.findOrCreateUser(ctx.from);
      await this.leadService.updateLeadStatus(leadId, 'rejected', user.id, 'Mijoz rad etdi');
      await ctx.answerCbQuery('✖ Lead rad etildi');
      await ctx.editMessageText('Lead rad etildi!');
    } catch (error) {
      console.error('LeadReject xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action(/^call_(\d+)$/)
  async onLeadCall(@Ctx() ctx: SceneContext) {
    try {
      const leadId = parseInt(ctx.callbackQuery['data'].split('_')[1]);
      await ctx.answerCbQuery('📞 Qoʻngʻiroq qilinadi');
      await ctx.reply('Mijozga qoʻngʻiroq qiling va natijani kiriting:');
    } catch (error) {
      console.error('LeadCall xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action('roleRegistrar')
  async onRoleRegistrar(@Ctx() ctx: SceneContext) {
    try {
      await ctx.answerCbQuery('📋 Registrar roli tanlandi');
      await ctx.editMessageText('Registrar roliga oʻzgartirildi');
    } catch (error) {
      console.error('RoleRegistrar xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action('roleOperator')
  async onRoleOperator(@Ctx() ctx: SceneContext) {
    try {
      await ctx.answerCbQuery('🎮 Operator roli tanlandi');
      await ctx.editMessageText('Operator roliga oʻzgartirildi');
    } catch (error) {
      console.error('RoleOperator xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action('roleAdmin')
  async onRoleAdmin(@Ctx() ctx: SceneContext) {
    try {
      await ctx.answerCbQuery('👑 Admin roli tanlandi');
      await ctx.editMessageText('Admin roliga oʻzgartirildi');
    } catch (error) {
      console.error('RoleAdmin xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action('role_cancel')
  async onRoleCancel(@Ctx() ctx: SceneContext) {
    try {
      await ctx.answerCbQuery('❌ Bekor qilindi');
      await ctx.deleteMessage();
    } catch (error) {
      console.error('RoleCancel xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action('exportDaily')
  async onExportDaily(@Ctx() ctx: SceneContext) {
    try {
      await ctx.answerCbQuery('📅 Kunlik eksport');
      await ctx.reply('Kunlik eksport tayyorlanmoqda...');
    } catch (error) {
      console.error('ExportDaily xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action('exportMonthly')
  async onExportMonthly(@Ctx() ctx: SceneContext) {
    try {
      await ctx.answerCbQuery('📆 Oylik eksport');
      await ctx.reply('Oylik eksport tayyorlanmoqda...');
    } catch (error) {
      console.error('ExportMonthly xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action('exportAll')
  async onExportAll(@Ctx() ctx: SceneContext) {
    try {
      await ctx.answerCbQuery('📊 Toʻliq eksport');
      await ctx.reply('Toʻliq eksport tayyorlanmoqda...');
    } catch (error) {
      console.error('ExportAll xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  @Action('exportExcel')
  async onExportExcel(@Ctx() ctx: SceneContext) {
    try {
      await ctx.answerCbQuery('📥 Excel yuklanmoqda');
      await ctx.reply('Excel fayl tayyorlanmoqda...');
    } catch (error) {
      console.error('ExportExcel xatosi:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  //! ============== ORQAGA TUGMASI ==============
  @Hears('⬅️ Orqaga')
  async onBack(@Ctx() ctx: SceneContext) {
    try {
      console.log('⬅️ Orqaga tugmasi bosildi, currentMenu:', ctx.session?.currentMenu);
      
      const user = await this.botService.findOrCreateUser(ctx.from);
      
      // Agar scene bo'lsa, undan chiqish
      if (ctx.scene?.current) {
        await ctx.scene.leave();
      }
      
      // Navigatsiya tarixini saqlash uchun session dan foydalanamiz
      if (!ctx.session) ctx.session = {};
      
      // Joriy menyuni aniqlash (qayerdan kelgan)
      const currentMenu = ctx.session.currentMenu || 'main';
      
      // Orqaga qaytish logikasi
      if (currentMenu === 'admin') {
        // Admin paneldan asosiy menyuga qaytish
        ctx.session.currentMenu = 'main';
        await ctx.reply(
          '🏠 Asosiy menyu',
          this.mainKeyboard.getMainKeyboard(user.role)
        );
      }
      else if (currentMenu === 'stats' || currentMenu === 'users' || 
               currentMenu === 'cars' || currentMenu === 'insurances' ||
               currentMenu === 'leads' || currentMenu === 'finance' || 
               currentMenu === 'reports' || currentMenu === 'settings') {
        // Bo'limlardan admin panelga qaytish
        ctx.session.currentMenu = 'admin';
        await ctx.reply(
          '👑 Admin panel',
          this.adminKeyboard.getAdminMainKeyboard()
        );
      }
      else if (currentMenu === 'operator_leads') {
        // Operator leadlar panelidan operator asosiy menyusiga qaytish
        ctx.session.currentMenu = 'main';
        await ctx.reply(
          '🏠 Asosiy menyu',
          this.mainKeyboard.getMainKeyboard(user.role)
        );
      }
      else {
        // Default: asosiy menyu
        ctx.session.currentMenu = 'main';
        await ctx.reply(
          '🏠 Asosiy menyu',
          this.mainKeyboard.getMainKeyboard(user.role)
        );
      }
    } catch (error) {
      console.error('Back xatosi:', error);
      await ctx.reply('❌ Orqaga qaytishda xatolik yuz berdi.');
    }
  }

  // ============== BEKOR QILISH ==============
  @Hears('❌ Bekor qilish')
  async onCancel(@Ctx() ctx: SceneContext) {
    try {
      if (ctx.scene) await ctx.scene.leave();
      const user = await this.botService.findOrCreateUser(ctx.from);
      await ctx.reply('❌ Amal bekor qilindi', this.mainKeyboard.getMainKeyboard(user.role));
    } catch (error) {
      console.error('Cancel xatosi:', error);
      await ctx.reply('❌ Bekor qilishda xatolik yuz berdi.');
    }
  }
}
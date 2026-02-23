import { Injectable } from '@nestjs/common';
import { Scene, SceneEnter, On, Ctx, Action, SceneLeave } from 'nestjs-telegraf';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Car } from '../../../database/entities/car.entity';
import { CarInsurance } from '../../../database/entities/insurance.entity';
import { User } from '../../../database/entities/user.entity';
import { BotService } from '../bot.service';
import { PhoneUtil } from '../../../common/utils/phone.util';
import { DateUtil } from '../../../common/utils/date.util';
import { KPI } from '../../../common/constants/kpi.constants';
import { SceneContext } from './scane-contestx.interface';
import { SCENES } from '../../../common/constants/bot.constants';
import { Markup } from 'telegraf';
import { MainKeyboard } from '../keyboards/main.keyboard';
// src/modules/bot/scenes/add-car.scene.ts

@Scene(SCENES.addCar)
@Injectable()
export class AddCarScene {
  private tempData = new Map<number, any>();

  constructor(
    @InjectRepository(Car) private carRepo: Repository<Car>,
    @InjectRepository(CarInsurance) private insuranceRepo: Repository<CarInsurance>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private botService: BotService,
    private mainKeyboard: MainKeyboard,  // ✅ MainKeyboard qo'shildi
  ) {}

  @SceneEnter()
  async onEnter(@Ctx() ctx: SceneContext) {
    const userId = ctx.from?.id;
    if (!userId) {
      await ctx.reply('❌ Foydalanuvchi topilmadi!');
      await this.returnToMainMenu(ctx);  // ✅ Asosiy menyuga qaytish
      return;
    }
    
    this.tempData.set(userId, { step: 1 });
    
    await ctx.reply(
      '1️⃣ Avtomobil raqamini kiriting:\nMasalan: 01A123BB',
      Markup.keyboard([['❌ Bekor qilish']]).resize()
    );
  }

  @On('text')
  async onText(@Ctx() ctx: SceneContext) {
    const userId = ctx.from?.id;
    if (!userId) return;

    const data = this.tempData.get(userId);
    if (!data) {
      await ctx.reply('❌ Xatolik yuz berdi. Qaytadan boshlang.');
      await this.returnToMainMenu(ctx);  // ✅ Asosiy menyuga qaytish
      return;
    }

    const text = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
    
    // Bekor qilish tugmasi bosilganda
    if (text === '❌ Bekor qilish') {
      await ctx.reply('❌ Amal bekor qilindi');
      await this.returnToMainMenu(ctx);  // ✅ Asosiy menyuga qaytish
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
        
        await ctx.reply(
          '2️⃣ Telefon raqamini kiriting:\nMasalan: 998901234567',
          Markup.keyboard([['❌ Bekor qilish']]).resize()
        );
        
      } else if (data.step === 2) {
        if (!PhoneUtil.validate(text.trim())) {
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
        
        await ctx.reply(
          '3️⃣ Sug\'urta tugash sanasini tanlang:',
          {
            reply_markup: { 
              inline_keyboard: buttons 
            }
          }
        );
      }
    } catch (error) {
      console.error('Add car scene error:', error);
      await ctx.reply('❌ Xatolik yuz berdi. Qaytadan urinib ko\'ring.');
    }
  }

  @Action(/^date_.+/)
  async onDate(@Ctx() ctx: SceneContext) {
    const userId = ctx.from?.id;
    if (!userId) {
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
      return;
    }

    const data = this.tempData.get(userId);
    
    if (!data || data.step !== 3) {
      await ctx.answerCbQuery('❌ Xatolik yuz berdi. Qaytadan boshlang.');
      await this.returnToMainMenu(ctx);  // ✅ Asosiy menyuga qaytish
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
        await this.returnToMainMenu(ctx);  // ✅ Asosiy menyuga qaytish
        return;
      }

      // Avtomobilni saqlash
      const car = new Car();
      car.plateNumber = data.plate!;
      car.ownerPhone = data.phone!;
      car.createdById = user.id;
      const savedCar = await this.carRepo.save(car);
      
      // Sug'urtani saqlash
      const insurance = new CarInsurance();
      insurance.carId = savedCar.id;
      insurance.startDate = now;
      insurance.endDate = endDate;
      insurance.createdById = user.id;
      insurance.status = 'active';
      await this.insuranceRepo.save(insurance);
      
      // KPI qo'shish
      await this.botService.addKpi(user.id, KPI.registrar.perCar, 'addCar', savedCar.id);
      
      // Ma'lumotlarni ko'rsatish
      const message = 
        '✅ <b>AVTOMOBIL MUVOFFAQIYATLI QO\'SHILDI!</b>\n\n' +
        `🚗 <b>Avtomobil raqami:</b> ${data.plate}\n` +
        `📞 <b>Telefon raqam:</b> ${PhoneUtil.display(data.phone!)}\n` +
        `📅 <b>Sug'urta tugash sanasi:</b> ${endDate.toLocaleDateString('uz-UZ')}\n` +
        `⏱️ <b>Qo'shilgan vaqt:</b> ${now.toLocaleTimeString('uz-UZ')}\n` +
        `📆 <b>Sana:</b> ${now.toLocaleDateString('uz-UZ')}\n\n` +
        `💰 <b>KPI:</b> +${KPI.registrar.perCar.toLocaleString()} so'm`;
      
      await ctx.replyWithHTML(message);
      
      this.tempData.delete(userId);
      await this.returnToMainMenu(ctx);  // ✅ Asosiy menyuga qaytish
      
    } catch (error) {
      console.error('Save car error:', error);
      await ctx.reply('❌ Saqlashda xatolik yuz berdi!');
      await this.returnToMainMenu(ctx);  // ✅ Asosiy menyuga qaytish
    }
  }

  // ✅ ASOSIY MENYUGA QAYTISH METODI
  private async returnToMainMenu(ctx: SceneContext) {
    try {
      const user = await this.botService.findOrCreateUser(ctx.from);
      await ctx.reply(
        '🏠 Asosiy menyu',
        this.mainKeyboard.getMainKeyboard(user.role)
      );
      await this.leaveScene(ctx);
    } catch (error) {
      console.error('Return to main menu error:', error);
      await this.leaveScene(ctx);
    }
  }

  @SceneLeave()
  async onLeave(@Ctx() ctx: SceneContext) {
    const userId = ctx.from?.id;
    if (userId) {
      this.tempData.delete(userId);
    }
  }

  private async leaveScene(ctx: SceneContext): Promise<void> {
    try {
      if (ctx.scene && typeof ctx.scene.leave === 'function') {
        await ctx.scene.leave();
      }
    } catch (error) {
      console.error('Scene leave error:', error);
    }
  }
}
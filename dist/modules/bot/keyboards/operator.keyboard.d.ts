import { Markup } from 'telegraf';
export declare class OperatorKeyboard {
    getOperatorMainKeyboard(): Markup.Markup<import("@telegraf/types").ReplyKeyboardMarkup>;
    getLeadsMenuKeyboard(): Markup.Markup<import("@telegraf/types").ReplyKeyboardMarkup>;
    getLeadStatusKeyboard(leadId: number): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
    getLeadFilterKeyboard(): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
    getPaginationKeyboard(currentPage: number, totalPages: number): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
    getContactKeyboard(phone: string, carPlate: string): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
}

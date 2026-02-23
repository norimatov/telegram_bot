import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';

@Injectable()
export class ExcelService {
  async exportToExcel(data: any[], type: string): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(type);

    if (data.length === 0) {
      worksheet.addRow(['No data']);
    } else {
      const headers = Object.keys(data[0]);
      worksheet.columns = headers.map(header => ({
        header: this.formatHeader(header),
        key: header,
        width: 20
      }));

      data.forEach(item => {
        worksheet.addRow(item);
      });

      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as any;
  }

  private formatHeader(header: string): string {
    return header
      .split(/(?=[A-Z])/)
      .join(' ')
      .replace(/^\w/, c => c.toUpperCase());
  }

  async exportUserRating(users: any[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('User Rating');

    worksheet.columns = [
      { header: 'Reyting', key: 'rank', width: 10 },
      { header: 'Ism', key: 'name', width: 30 },
      { header: 'Rol', key: 'role', width: 15 },
      { header: 'Avtomobillar', key: 'carsAdded', width: 15 },
      { header: 'Leadlar', key: 'leadsClosed', width: 15 },
      { header: 'Daromad', key: 'totalEarned', width: 20 }
    ];

    users.forEach(user => {
      worksheet.addRow({
        rank: user.rank,
        name: user.name,
        role: user.role,
        carsAdded: user.carsAdded,
        leadsClosed: user.leadsClosed,
        totalEarned: `${user.totalEarned.toLocaleString()} so'm`
      });
    });

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as any;
  }
}
export declare class ExcelService {
    exportToExcel(data: any[], type: string): Promise<Buffer>;
    private formatHeader;
    exportUserRating(users: any[]): Promise<Buffer>;
}

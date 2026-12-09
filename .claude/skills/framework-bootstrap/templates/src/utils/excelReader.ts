import ExcelJS from 'exceljs';
import fs from 'node:fs';
import { resolveDataFile } from './dataPath';

export type Cell = string | number | boolean | Date | null;
export type Row = Record<string, Cell>;

/** Excel (.xlsx) test data. First row of a sheet = headers. Formulas return their cached result.
 *   await ExcelData.rows('login.xlsx', 'Sheet1')                        -> Row[]
 *   await ExcelData.find('login.xlsx', 'Sheet1', { TestCase: 'TC01' })  -> Row | undefined
 *   await ExcelData.value('login.xlsx', 'Sheet1', { TestCase: 'TC01' }, 'Password')
 *   await ExcelData.cell('login.xlsx', 'Sheet1', 'B2')
 *   await ExcelData.sheetNames('login.xlsx')
 */
export class ExcelData {
  private static cache = new Map<string, ExcelJS.Workbook>();

  private static async workbook(file: string): Promise<ExcelJS.Workbook> {
    const p = resolveDataFile(file);
    const key = `${p}:${fs.statSync(p).mtimeMs}`;
    if (!this.cache.has(key)) {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.readFile(p);
      this.cache.set(key, wb);
    }
    return this.cache.get(key)!;
  }

  private static async sheet(file: string, sheet?: string | number): Promise<ExcelJS.Worksheet> {
    const wb = await this.workbook(file);
    const ws = sheet === undefined ? wb.worksheets[0] : typeof sheet === 'number' ? wb.worksheets[sheet] : wb.getWorksheet(sheet);
    if (!ws) throw new Error(`Sheet "${sheet}" not found in ${file}. Available: ${wb.worksheets.map((w) => w.name).join(', ')}`);
    return ws;
  }

  private static norm(v: any): Cell {
    if (v === null || v === undefined) return null;
    if (v instanceof Date) return v;
    if (typeof v === 'object') {
      if ('result' in v) return this.norm(v.result);                       // formula
      if ('richText' in v) return v.richText.map((t: any) => t.text).join('');
      if ('text' in v) return String(v.text);                              // hyperlink
      if ('error' in v) return String(v.error);
      return String(v);
    }
    return v as Cell;
  }

  static async sheetNames(file: string): Promise<string[]> {
    return (await this.workbook(file)).worksheets.map((w) => w.name);
  }

  static async rows(file: string, sheet?: string | number): Promise<Row[]> {
    const ws = await this.sheet(file, sheet);
    const headers: string[] = [];
    ws.getRow(1).eachCell({ includeEmpty: false }, (c, i) => (headers[i] = String(this.norm(c.value) ?? '').trim()));
    const out: Row[] = [];
    ws.eachRow({ includeEmpty: false }, (row, n) => {
      if (n === 1) return;
      const r: Row = {};
      headers.forEach((h, i) => { if (h) r[h] = this.norm(row.getCell(i).value); });
      if (Object.values(r).some((v) => v !== null && v !== '')) out.push(r);
    });
    return out;
  }

  static async find(file: string, sheet: string | number | undefined, where: Record<string, string | number>): Promise<Row | undefined> {
    return (await this.rows(file, sheet)).find((r) => Object.entries(where).every(([k, v]) => String(r[k]) === String(v)));
  }

  static async value(file: string, sheet: string | number | undefined, where: Record<string, string | number>, column: string): Promise<Cell> {
    const row = await this.find(file, sheet, where);
    if (!row) throw new Error(`No row matching ${JSON.stringify(where)} in ${file}`);
    if (!(column in row)) throw new Error(`Column "${column}" not found in ${file}. Columns: ${Object.keys(row).join(', ')}`);
    return row[column];
  }

  static async cell(file: string, sheet: string | number | undefined, address: string): Promise<Cell> {
    return this.norm((await this.sheet(file, sheet)).getCell(address).value);
  }
}

import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import { withTimestampedName } from './docx';
import { checklistDateDisplay, numberChecklistRows, type ChecklistLabels, type TenderChecklist, type TenderChecklistItem } from './checklist';

const CM = 567;
const WORD_WIDTHS = [1.3, 5.5, 4.8, 4.9, 1.6].map(value => Math.round(value * CM)) as [number, number, number, number, number];
const WORD_TOTAL = WORD_WIDTHS.reduce((sum, value) => sum + value, 0);
const BORDER = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const CELL_BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };

function safePart(value: string) {
  return value.normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/\s+/g, '_').replace(/_+/g, '_').replace(/^[._]+|[._]+$/g, '').slice(0, 90) || 'Goi_thau';
}

export function checklistFileName(tenderName: string, extension: 'docx' | 'xlsx', at = new Date()) {
  const docxName = withTimestampedName(`Checklist_${safePart(tenderName)}.docx`, at);
  return extension === 'docx' ? docxName : docxName.replace(/\.docx$/i, '.xlsx');
}

function wordCell(text: string, width: number, options: { bold?: boolean; center?: boolean; span?: number } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    ...(options.span && options.span > 1 ? { columnSpan: options.span } : {}),
    borders: CELL_BORDERS,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 70, bottom: 70, left: 80, right: 80 },
    children: [new Paragraph({
      alignment: options.center ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [new TextRun({ text, bold: options.bold ?? false, font: 'Times New Roman', size: 26 })],
    })],
  });
}

export function buildChecklistDocument(checklist: TenderChecklist, tenderName: string, labels: ChecklistLabels, rows: readonly TenderChecklistItem[]) {
  const numbered = numberChecklistRows(rows);
  const tableRows = [
    new TableRow({ children: [wordCell(checklist.title, WORD_TOTAL, { bold: true, center: true, span: 5 })] }),
    new TableRow({ children: [wordCell(`TÊN GÓI THẦU: ${tenderName}`, WORD_TOTAL, { bold: true, span: 5 })] }),
    new TableRow({ tableHeader: true, children: [labels.stt, labels.content, labels.number, labels.date, labels.note].map((label, index) => wordCell(label, WORD_WIDTHS[index] ?? 0, { bold: true, center: true })) }),
    ...numbered.map(({ row, number }) => row.kind === 'section'
      ? new TableRow({ children: [
          wordCell(number, WORD_WIDTHS[0], { bold: true, center: true }),
          wordCell(row.label, WORD_TOTAL - WORD_WIDTHS[0], { bold: true, span: 4 }),
        ] })
      : new TableRow({ children: [
          wordCell(number, WORD_WIDTHS[0], { center: true }),
          wordCell(row.label, WORD_WIDTHS[1]),
          wordCell(row.doc_number, WORD_WIDTHS[2]),
          wordCell(checklistDateDisplay(row.doc_date), WORD_WIDTHS[3], { center: true }),
          wordCell(row.note, WORD_WIDTHS[4]),
        ] })),
  ];
  const table = new Table({
    width: { size: WORD_TOTAL, type: WidthType.DXA },
    columnWidths: WORD_WIDTHS,
    borders: CELL_BORDERS,
    rows: tableRows,
  });
  return new Document({
    styles: { default: { document: { run: { font: 'Times New Roman', size: 26 } } } },
    sections: [{
      properties: {
        page: {
          size: { width: WORD_TOTAL + 2268, height: 15840 },
          margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
        },
      },
      children: [table],
    }],
  });
}

export function createChecklistDocxBlob(checklist: TenderChecklist, tenderName: string, labels: ChecklistLabels, rows: readonly TenderChecklistItem[]) {
  return Packer.toBlob(buildChecklistDocument(checklist, tenderName, labels, rows));
}

function isoDate(value: string | null) {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export async function buildChecklistWorkbook(checklist: TenderChecklist, tenderName: string, labels: ChecklistLabels, rows: readonly TenderChecklistItem[], at = new Date()) {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'OfficeFlow';
  workbook.created = at;
  const sheet = workbook.addWorksheet('Checklist', { views: [{ state: 'frozen', ySplit: 5 }] });
  sheet.columns = [{ width: 6 }, { width: 31 }, { width: 20 }, { width: 16 }, { width: 18 }];
  sheet.mergeCells('A2:E2');
  sheet.getCell('A2').value = checklist.title;
  sheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  sheet.getCell('A2').font = { name: 'Times New Roman', size: 12, bold: true };
  sheet.getRow(2).height = 32;
  sheet.mergeCells('A3:E3');
  sheet.getCell('A3').value = `TÊN GÓI THẦU: ${tenderName}    Thời gian: ngày ${checklistDateDisplay(at.toISOString())}`;
  sheet.getCell('A3').font = { name: 'Times New Roman', size: 12, bold: true };
  sheet.getCell('A3').alignment = { vertical: 'middle', wrapText: true };
  sheet.getRow(3).height = 30;
  sheet.getRow(5).values = [labels.stt, labels.content, labels.number, labels.date, labels.note];
  sheet.getRow(5).font = { name: 'Times New Roman', size: 12, bold: true };
  sheet.getRow(5).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

  let excelRow = 6;
  for (const { row, number } of numberChecklistRows(rows)) {
    const target = sheet.getRow(excelRow);
    if (row.kind === 'section') {
      target.getCell(1).value = number;
      target.getCell(2).value = row.label;
      sheet.mergeCells(excelRow, 2, excelRow, 5);
      target.font = { name: 'Times New Roman', size: 12, bold: true };
    } else {
      target.getCell(1).value = Number(number);
      target.getCell(2).value = row.label;
      target.getCell(3).value = row.doc_number;
      const date = isoDate(row.doc_date);
      if (date) {
        target.getCell(4).value = date;
        target.getCell(4).numFmt = 'dd/mm/yyyy';
      }
      target.getCell(5).value = row.note;
      target.font = { name: 'Times New Roman', size: 12 };
    }
    target.alignment = { vertical: 'middle', wrapText: true };
    target.getCell(1).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    if (row.kind === 'item') target.getCell(4).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    excelRow += 1;
  }

  for (let rowIndex = 2; rowIndex < excelRow; rowIndex += 1) {
    const row = sheet.getRow(rowIndex);
    row.eachCell({ includeEmpty: true }, cell => {
      cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      if (!cell.font?.name) cell.font = { name: 'Times New Roman', size: 12 };
    });
  }
  return workbook;
}

export async function createChecklistXlsxBlob(checklist: TenderChecklist, tenderName: string, labels: ChecklistLabels, rows: readonly TenderChecklistItem[], at = new Date()) {
  const workbook = await buildChecklistWorkbook(checklist, tenderName, labels, rows, at);
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

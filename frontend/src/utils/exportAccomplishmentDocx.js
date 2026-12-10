import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  BorderStyle,
  AlignmentType,
} from 'docx';

const FONT_NAME = 'Century Gothic';
const HEADER_BLUE = '1D4ED8';

const thinBorder = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: '1E293B',
};

const cellBorders = {
  top: thinBorder,
  bottom: thinBorder,
  left: thinBorder,
  right: thinBorder,
};

function makeTapInWeekCell(entry) {
  const lines = [
    entry.weekAndDate || '',
    `Activity: ${entry.activity || 'Not linked to an attendance activity'}`,
    `Time in: ${entry.timeIn || '________'}`,
    `Time out: ${entry.timeOut || '________'}`,
    `Hours Accumulated: ${entry.hoursAccumulated ?? '____'} Hours`,
  ];

  return new TableCell({
    width: { size: 42, type: WidthType.PERCENTAGE },
    borders: cellBorders,
    margins: { top: 100, bottom: 100, left: 140, right: 140 },
    children: lines.map(
      (line, idx) =>
        new Paragraph({
          spacing: { after: idx === lines.length - 1 ? 0 : 40 },
          children: [new TextRun({ text: line, size: 20, font: FONT_NAME })],
        })
    ),
  });
}

function makeManualAccomplishmentCell(text) {
  return new TableCell({
    width: { size: 58, type: WidthType.PERCENTAGE },
    borders: cellBorders,
    margins: { top: 100, bottom: 100, left: 140, right: 140 },
    children: [
      new Paragraph({
        children: [
          new TextRun({
            text: text || '',
            size: 20,
            font: FONT_NAME,
          }),
        ],
      }),
    ],
  });
}

export async function downloadAccomplishmentDocx({
  fileName,
  monthLabel,
  reportTitle,
  beneficiaryName,
  durationText,
  officeName,
  submissionDate,
  entries = [],
  totalHours = 0,
  preparedByName,
  preparedByRole,
  certifiedByName,
  certifiedByRole,
}) {
  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      new TableCell({
        width: { size: 42, type: WidthType.PERCENTAGE },
        borders: cellBorders,
        margins: { top: 100, bottom: 100, left: 140, right: 140 },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'WEEK', bold: true, size: 22, font: FONT_NAME }),
            ],
          }),
        ],
      }),
      new TableCell({
        width: { size: 58, type: WidthType.PERCENTAGE },
        borders: cellBorders,
        margins: { top: 100, bottom: 100, left: 140, right: 140 },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: 'ACCOMPLISHMENT/S',
                bold: true,
                size: 22,
                font: FONT_NAME,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const bodyRows = entries.map(
    (entry) =>
      new TableRow({
        children: [
          makeTapInWeekCell(entry),
          makeManualAccomplishmentCell(entry.accomplishment),
        ],
      })
  );

  const doc = new Document({
    sections: [
      {
        children: [
          // 14pt blue (docx size is half-points: 14pt = 28)
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: 'SK POTRERO SUMMER JOB EMPLOYMENT 2026',
                bold: true,
                size: 28,
                color: HEADER_BLUE,
                font: FONT_NAME,
              }),
            ],
          }),
          // 28pt blue (28pt = 56)
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: 'ACCOMPLISHMENT REPORT',
                bold: true,
                size: 56,
                color: HEADER_BLUE,
                font: FONT_NAME,
              }),
            ],
          }),
          // 14pt blue (14pt = 28)
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 220 },
            children: [
              new TextRun({
                text: `FOR THE MONTH OF ${String(monthLabel || '________________').toUpperCase()}`,
                bold: true,
                size: 28,
                color: HEADER_BLUE,
                font: FONT_NAME,
              }),
            ],
          }),
          ...[
            `Report Title: ${reportTitle || ''}`,
            `Beneficiary’s Name: ${beneficiaryName || ''}`,
            `Accomplishment Duration: ${durationText || ''}`,
            `Office Name: ${officeName || ''}`,
            `Submission Date: ${submissionDate || ''}`,
          ].map(
            (line) =>
              new Paragraph({
                spacing: { after: 60 },
                children: [new TextRun({ text: line, size: 22, font: FONT_NAME })],
              })
          ),
          new Paragraph({
            spacing: { before: 180, after: 60 },
            children: [
              new TextRun({
                text: 'PART I: WEEKLY ACCOMPLISHMENT REPORT',
                bold: true,
                size: 22,
                font: FONT_NAME,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 140 },
            children: [
              new TextRun({
                text: 'The beneficiaries should give a brief and concise report of the task performed during the training and how it was accomplished.',
                size: 20,
                font: FONT_NAME,
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...bodyRows],
          }),
          new Paragraph({
            spacing: { before: 220, after: 100 },
            children: [
              new TextRun({
                text: 'PART II: DOCUMENTATION',
                bold: true,
                size: 22,
                font: FONT_NAME,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 220 },
            children: [
              new TextRun({
                text: '',
                size: 20,
                font: FONT_NAME,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: `TOTAL NO. OF HOURS:   ${totalHours} HOURS  .`,
                bold: true,
                size: 22,
                font: FONT_NAME,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: 'Prepared by:', size: 22, font: FONT_NAME }),
            ],
          }),
          new Paragraph({
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: String(preparedByName || '').toUpperCase(),
                bold: true,
                size: 22,
                font: FONT_NAME,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 160 },
            children: [
              new TextRun({ text: preparedByRole || '', size: 20, font: FONT_NAME }),
            ],
          }),
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: 'Certified by:', size: 22, font: FONT_NAME }),
            ],
          }),
          new Paragraph({
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: String(certifiedByName || '').toUpperCase(),
                bold: true,
                size: 22,
                font: FONT_NAME,
              }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: certifiedByRole || '', size: 20, font: FONT_NAME }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const namePart = String(beneficiaryName || 'DRAFT')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
  const fallbackName = `ACCOMPLISHMENT-REPORT-${namePart}-${monthLabel || 'DRAFT'}.docx`;
  const trimmedCustom = String(fileName || '').trim();
  const finalFileName = trimmedCustom
    ? trimmedCustom.toLowerCase().endsWith('.docx')
      ? trimmedCustom
      : `${trimmedCustom}.docx`
    : fallbackName;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = finalFileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
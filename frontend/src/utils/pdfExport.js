import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const BUSINESS_NAME = 'AguaVita Water Refilling Station';
const BUSINESS_CONTACT =
  'Barangay 10, Impalambong, Malaybalay City, Bukidnon  |  +63 917 555 0100  |  support@aguavita.local';

let cachedLogoDataUrl = null;

async function loadLogoDataUrl() {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = '/assets/images/logo.png';
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 64;
    canvas.height = img.naturalHeight || 64;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    cachedLogoDataUrl = canvas.toDataURL('image/png');
    return cachedLogoDataUrl;
  } catch {
    return null;
  }
}

/**
 * jsPDF's built-in Helvetica font only supports Latin-1/WinAnsi and mangles '₱' into '±' with wide spacing.
 * Convert '₱' to 'PHP ' so all currency values render crisply.
 */
function cleanPdfText(value) {
  return String(value ?? '')
    .replace(/₱\s*/g, 'PHP ')
    .replace(/\u2022/g, '|')
    .replace(/\u2014/g, '-');
}

export function formatPdfDateTime(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getPdfPalette() {
  const isDark =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme') === 'dark';

  if (isDark) {
    return {
      isDark: true,
      pageBg: [15, 23, 42],
      surfaceBg: [23, 35, 58],
      altRowBg: [19, 30, 50],
      navyBanner: [20, 55, 117],
      headerBg: [20, 55, 117],
      headerText: [248, 250, 252],
      text: [226, 232, 240],
      muted: [148, 163, 184],
      accent: [125, 211, 252],
      gold: [245, 185, 66],
      barBg: [36, 52, 82],
      barFill: [56, 189, 248],
      border: [42, 61, 96],
    };
  }

  return {
    isDark: false,
    pageBg: [255, 255, 255],
    surfaceBg: [244, 247, 251],
    altRowBg: [248, 250, 252],
    navyBanner: [20, 55, 117],
    headerBg: [20, 55, 117],
    headerText: [255, 255, 255],
    text: [15, 23, 42],
    muted: [100, 116, 139],
    accent: [20, 55, 117],
    gold: [180, 120, 20],
    barBg: [226, 232, 240],
    barFill: [20, 55, 117],
    border: [226, 232, 240],
  };
}

function paintPageBackground(doc, palette) {
  if (palette.isDark) {
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.setFillColor(...palette.pageBg);
    doc.rect(0, 0, w, h, 'F');
  }
}

function applyFooters(doc, palette, generatedLabel, reportId = '') {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 40;
  const totalPages = doc.getNumberOfPages();

  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    const footerY = pageHeight - 30;
    doc.setDrawColor(...palette.border);
    doc.line(marginX, footerY - 12, pageWidth - marginX, footerY - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...palette.muted);
    doc.text(cleanPdfText(`${BUSINESS_NAME}  |  ${generatedLabel}`), marginX, footerY);
    const rightText = reportId
      ? cleanPdfText(`${reportId}  |  Page ${i} of ${totalPages}`)
      : `Page ${i} of ${totalPages}`;
    doc.text(rightText, pageWidth - marginX, footerY, { align: 'right' });
  }
}

function ensureSpace(doc, cursorY, neededHeight, palette) {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (cursorY + neededHeight > pageHeight - 60) {
    doc.addPage();
    paintPageBackground(doc, palette);
    return 44;
  }
  return cursorY;
}

export async function exportFormalPdf({
  filename = 'report.pdf',
  title = 'Station Report',
  period = `As of ${formatPdfDateTime()}`,
  preparedBy = 'Station Staff',
  columns = [],
  rows = [],
  totals = [],
  metaLines = [],
}) {
  const safeTotals = totals.map((t) => `${t.label}: ${cleanPdfText(t.value)}`).join('   |   ');
  return exportExecutiveReportPdf({
    filename,
    eyebrow: 'AGUAVITA STATION REPORT',
    title,
    subtitle: metaLines.length
      ? cleanPdfText(metaLines.join('  |  '))
      : `Prepared by ${preparedBy}  |  ${formatPdfDateTime(new Date())}`,
    reportId: `DOC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
    period,
    preparedBy,
    bannerTitle: 'SUMMARY TOTALS',
    bannerHeadline: safeTotals || `${rows.length} record(s) included`,
    bannerSub: `${rows.length} row(s)`,
    columns,
    rows,
  });
}

export async function exportExecutiveReportPdf({
  filename = 'station-operations-report.pdf',
  eyebrow = 'STATION OPERATIONS',
  title = 'Operations Performance Report',
  subtitle = '',
  reportId = `RPT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
  period = '',
  preparedBy = 'Station Staff',
  bannerTitle = 'OVERALL STATION PERFORMANCE',
  bannerHeadline = '',
  bannerSub = '',
  metrics = [],
  highlights = [],
  followUps = [],
  summaryComment = '',
  columns = [],
  rows = [],
}) {
  const palette = getPdfPalette();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 40;
  const contentWidth = pageWidth - marginX * 2;
  const logoDataUrl = await loadLogoDataUrl();
  const generatedLabel = `Generated: ${formatPdfDateTime(new Date())}`;

  paintPageBackground(doc, palette);

  // Clean Top Header with Logo & Contact Details (no heavy border box)
  let cursorY = 30;
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', marginX, cursorY, 30, 30);
  }
  const textX = logoDataUrl ? marginX + 40 : marginX;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...palette.text);
  doc.text(BUSINESS_NAME, textX, cursorY + 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...palette.muted);
  doc.text(cleanPdfText(BUSINESS_CONTACT), textX, cursorY + 24);

  doc.setDrawColor(...palette.border);
  doc.line(marginX, cursorY + 38, pageWidth - marginX, cursorY + 38);

  cursorY += 56;

  // Eyebrow + Title + Subtitle
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...palette.gold);
  doc.text(cleanPdfText(eyebrow).toUpperCase(), marginX, cursorY);

  cursorY += 21;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(...palette.text);
  doc.text(cleanPdfText(title), marginX, cursorY);

  cursorY += 15;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...palette.muted);
  doc.text(cleanPdfText(subtitle || generatedLabel), marginX, cursorY);

  cursorY += 16;

  // 3x2 Metadata Box
  doc.setFillColor(...palette.surfaceBg);
  doc.roundedRect(marginX, cursorY, contentWidth, 68, 4, 4, 'F');
  const colW = contentWidth / 3;
  const metaRows = [
    [
      { label: 'STATION', val: 'AguaVita Station' },
      { label: 'DOCUMENT ID', val: reportId },
      { label: 'PREPARED BY', val: preparedBy },
    ],
    [
      { label: 'REPORT PERIOD', val: period },
      { label: 'GENERATED', val: formatPdfDateTime(new Date()) },
      { label: 'TOTAL RECORDS', val: `${rows.length} record(s)` },
    ],
  ];

  metaRows.forEach((row, rIdx) => {
    const baseY = cursorY + 18 + rIdx * 30;
    row.forEach((cell, cIdx) => {
      const cellX = marginX + 12 + cIdx * colW;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...palette.muted);
      doc.text(cell.label, cellX, baseY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.text);
      const clipped = doc.splitTextToSize(cleanPdfText(cell.val || '-'), colW - 18)[0];
      doc.text(clipped, cellX, baseY + 12);
    });
  });

  cursorY += 82;

  // Deep Navy Overall Banner
  doc.setFillColor(...palette.navyBanner);
  doc.roundedRect(marginX, cursorY, contentWidth, 44, 4, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(191, 219, 254);
  doc.text(cleanPdfText(bannerTitle).toUpperCase(), marginX + 14, cursorY + 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(cleanPdfText(bannerHeadline), marginX + 14, cursorY + 33);

  if (bannerSub) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(226, 232, 240);
    doc.text(cleanPdfText(bannerSub), pageWidth - marginX - 14, cursorY + 32, { align: 'right' });
  }

  cursorY += 62;

  // Performance Metrics with Horizontal Progress Bars
  if (metrics.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...palette.accent);
    doc.text('OPERATIONAL METRICS', marginX, cursorY);
    cursorY += 16;

    metrics.forEach((m) => {
      cursorY = ensureSpace(doc, cursorY, 34, palette);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...palette.text);
      doc.text(cleanPdfText(m.label), marginX, cursorY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...palette.muted);
      doc.text(cleanPdfText(m.sub || ''), marginX, cursorY + 11);

      const barX = marginX + 165;
      const barW = contentWidth - 245;
      const pct = Math.max(0, Math.min(100, Number(m.percent || 0)));
      doc.setFillColor(...palette.barBg);
      doc.roundedRect(barX, cursorY - 6, barW, 8, 4, 4, 'F');
      if (pct > 0) {
        doc.setFillColor(...palette.barFill);
        doc.roundedRect(barX, cursorY - 6, Math.max(8, (barW * pct) / 100), 8, 4, 4, 'F');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...palette.accent);
      doc.text(cleanPdfText(m.displayValue), pageWidth - marginX, cursorY + 1, { align: 'right' });

      cursorY += 28;
    });
  }

  // Two-column Highlights & Attention Areas
  if (highlights.length > 0 || followUps.length > 0) {
    cursorY += 6;
    const maxItems = Math.max(highlights.length, followUps.length);
    cursorY = ensureSpace(doc, cursorY, 28 + maxItems * 22, palette);

    const leftX = marginX;
    const rightX = marginX + contentWidth / 2 + 12;
    const colTextW = contentWidth / 2 - 22;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...palette.accent);
    doc.text('OPERATIONAL HIGHLIGHTS', leftX, cursorY);

    doc.setTextColor(...palette.gold);
    doc.text('ATTENTION & FOLLOW-UPS', rightX, cursorY);

    cursorY += 16;
    let leftY = cursorY;
    let rightY = cursorY;

    highlights.forEach((text) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.accent);
      doc.text('+', leftX, leftY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...palette.text);
      const lines = doc.splitTextToSize(cleanPdfText(text), colTextW);
      doc.text(lines, leftX + 12, leftY);
      leftY += lines.length * 11 + 6;
    });

    followUps.forEach((text) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.gold);
      doc.text('>', rightX, rightY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...palette.text);
      const lines = doc.splitTextToSize(cleanPdfText(text), colTextW);
      doc.text(lines, rightX + 12, rightY);
      rightY += lines.length * 11 + 6;
    });

    cursorY = Math.max(leftY, rightY) + 10;
  }

  // Station Summary
  if (summaryComment) {
    const commentLines = doc.splitTextToSize(cleanPdfText(summaryComment), contentWidth);
    cursorY = ensureSpace(doc, cursorY, 32 + commentLines.length * 12, palette);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...palette.accent);
    doc.text('STATION SUMMARY', marginX, cursorY);
    cursorY += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...palette.text);
    doc.text(commentLines, marginX, cursorY);
    cursorY += commentLines.length * 12 + 12;
  }

  // Itemized Table
  if (columns.length > 0) {
    cursorY = ensureSpace(doc, cursorY, 70, palette);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...palette.accent);
    doc.text('ITEMIZED DETAILS', marginX, cursorY);

    const cleanColumns = columns.map(cleanPdfText);
    const cleanRows = rows.length
      ? rows.map((row) => row.map(cleanPdfText))
      : [['No records found.', ...columns.slice(1).map(() => '')]];

    autoTable(doc, {
      startY: cursorY + 8,
      margin: { left: marginX, right: marginX, bottom: 72 },
      head: [cleanColumns],
      body: cleanRows,
      theme: 'plain',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: 6,
        textColor: palette.text,
        fillColor: palette.pageBg,
        lineColor: palette.border,
        lineWidth: { bottom: 0.5 },
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: palette.headerBg,
        textColor: palette.headerText,
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: palette.altRowBg,
      },
      willDrawPage: (data) => {
        if (data.pageNumber > 1) {
          paintPageBackground(doc, palette);
        }
      },
    });
    cursorY = (doc.lastAutoTable?.finalY || cursorY + 30) + 20;
  }

  // Two Signature Sign-off Lines
  cursorY = ensureSpace(doc, cursorY, 46, palette);
  const sigRightX = pageWidth - marginX - 180;
  doc.setDrawColor(...palette.border);
  doc.line(marginX, cursorY + 12, marginX + 180, cursorY + 12);
  doc.line(sigRightX, cursorY + 12, pageWidth - marginX, cursorY + 12);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...palette.text);
  doc.text(cleanPdfText(preparedBy), marginX, cursorY + 24);
  doc.text('Station Owner / Manager', sigRightX, cursorY + 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...palette.muted);
  doc.text(cleanPdfText(`Prepared  |  ${formatPdfDateTime(new Date())}`), marginX, cursorY + 35);
  doc.text('Acknowledgement  |  Date: ___________', sigRightX, cursorY + 35);

  applyFooters(doc, palette, generatedLabel, reportId);
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export async function exportTransactionReceiptPdf({
  receiptNumber = '',
  orderNumber = '',
  date = new Date(),
  customerName = 'Walk-in Customer',
  customerAddress = '',
  gallonType = 'Purified Water (5-Gallon)',
  quantity = 1,
  totalAmount = 0,
  amountPaid = 0,
  tenderedAmount = null,
  changeAmount = 0,
  paymentMethod = 'Cash',
  paymentStatus = 'Paid',
  preparedBy = 'Station Staff',
} = {}) {
  const numTotal = Number(totalAmount || 0);
  const numPaid = Number(amountPaid || 0);
  const numTendered = tenderedAmount !== null && tenderedAmount !== undefined ? Number(tenderedAmount) : numPaid;
  const numChange = Number(changeAmount || 0);
  const balance = Math.max(0, numTotal - numPaid);
  const rcpId = receiptNumber || `RCP-${orderNumber || Date.now()}`;

  return exportExecutiveReportPdf({
    filename: `Receipt-${rcpId}.pdf`,
    eyebrow: 'OFFICIAL TRANSACTION RECEIPT',
    title: `Official Receipt ${rcpId}`,
    subtitle: `Order #${orderNumber || 'N/A'}  |  ${formatPdfDateTime(date)}`,
    reportId: rcpId,
    period: formatPdfDateTime(date),
    preparedBy,
    bannerTitle: `PAYMENT STATUS: ${String(paymentStatus).toUpperCase()}  (${paymentMethod})`,
    bannerHeadline: `Amount Paid: PHP ${numPaid.toFixed(2)}  |  Change (Sukli): PHP ${numChange.toFixed(2)}`,
    bannerSub: balance > 0 ? `Remaining Balance: PHP ${balance.toFixed(2)}` : 'Fully Settled',
    metrics: [
      { label: 'Customer', displayValue: customerName, sub: customerAddress || 'Registered Customer', percent: 100 },
      { label: 'Amount Tendered', displayValue: `PHP ${numTendered.toFixed(2)}`, sub: `Method: ${paymentMethod}`, percent: 100 },
      {
        label: 'Change Given (Sukli)',
        displayValue: `PHP ${numChange.toFixed(2)}`,
        sub: balance > 0 ? `Remaining Balance: PHP ${balance.toFixed(2)}` : 'Fully Settled',
        percent: numTotal > 0 ? Math.min(100, Math.round((numPaid / numTotal) * 100)) : 100,
      },
    ],
    columns: ['Item / Gallon', 'Qty', 'Order Total', 'Method', 'Paid', 'Change'],
    rows: [
      [
        gallonType,
        String(quantity),
        `PHP ${numTotal.toFixed(2)}`,
        paymentMethod,
        `PHP ${numPaid.toFixed(2)}`,
        `PHP ${numChange.toFixed(2)}`,
      ],
    ],
  });
}

import "server-only";
import PDFDocument from "pdfkit";
import type { StoreCompany } from "@backend/lib/mappers";

export type ReceiptItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  note?: string;
};

export type ReceiptData = {
  orderId: string;
  receiptNumber: string;
  date: Date;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  paymentMethod: string;
  paymentLabel: string;
  method: string;
  servedBy?: string;
  items: ReceiptItem[];
  subtotal: number;
  shipping: number;
  total: number;
  company: StoreCompany;
};

/** Matches the SmartLink paper receipt look (#4C3E91). */
const BRAND = "#4c3e91";
const INK = "#1a1528";
const MUTED = "#6b7280";
const LINE = "#e5e7eb";
const BOX = "#f3f4f6";

function money(amount: number) {
  return `RWF ${Math.round(amount).toLocaleString("en-RW")}`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function paymentDisplay(method: string) {
  const value = method.toLowerCase();
  if (value === "momo") return "Mobile Money";
  if (value === "cc") return "Card";
  if (value === "cash") return "Cash";
  if (value === "online") return "Online";
  return method || "Online";
}

export function buildReceiptNumber(orderId: string) {
  const digits = orderId.replace(/\D/g, "").slice(-6) || "1";
  return digits.padStart(6, "0");
}

export async function generateReceiptPdf(data: ReceiptData): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "A4",
    margin: 40,
    info: {
      Title: `Receipt #${data.receiptNumber}`,
      Author: data.company.name,
      Subject: `SmartLink order ${data.orderId}`,
    },
  });

  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));

  const pageWidth = doc.page.width;
  const left = 48;
  const right = pageWidth - 48;
  const contentWidth = right - left;
  const brandName = (data.company.shortName || "smartlink").toLowerCase();

  // Outer card frame
  doc
    .roundedRect(32, 32, pageWidth - 64, doc.page.height - 64, 10)
    .strokeColor("#d1d5db")
    .lineWidth(1)
    .stroke();

  // Logo circle + brand
  doc.circle(left + 16, 72, 16).fill(BRAND);
  doc
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(7)
    .text("smart", left + 5, 65, { width: 22, align: "center" })
    .text("link", left + 5, 74, { width: 22, align: "center" });

  doc
    .fillColor(BRAND)
    .font("Helvetica-Bold")
    .fontSize(20)
    .text(brandName, left + 42, 58);

  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text(data.company.location || "Rwanda", left + 42, 82)
    .text(data.company.phones[0] || "", left + 42, 94);

  // RECEIPT title (right)
  doc
    .fillColor(BRAND)
    .font("Helvetica-Bold")
    .fontSize(30)
    .text("RECEIPT", left, 56, { width: contentWidth, align: "right" });

  doc
    .fillColor(INK)
    .font("Helvetica")
    .fontSize(10)
    .text(formatDate(data.date), left, 92, { width: contentWidth, align: "right" });

  // Customer "To"
  const toX = left + contentWidth * 0.52;
  const toWidth = contentWidth * 0.48;
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(10)
    .text("To", toX, 120, { width: toWidth, align: "right" });
  doc
    .fillColor(INK)
    .font("Helvetica-Bold")
    .fontSize(12)
    .text(data.customerName, toX, 136, { width: toWidth, align: "right" });
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text(data.customerPhone || "—", toX, 154, { width: toWidth, align: "right" })
    .text(data.customerEmail || "—", toX, 166, { width: toWidth, align: "right" });

  // Items table header
  let y = 198;
  doc.rect(left, y, contentWidth, 28).fill(BRAND);
  doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9);
  doc.text("Items Description", left + 12, y + 9, { width: contentWidth * 0.46 });
  doc.text("Unit Price", left + contentWidth * 0.48, y + 9, {
    width: contentWidth * 0.18,
    align: "right",
  });
  doc.text("Qnt", left + contentWidth * 0.68, y + 9, {
    width: contentWidth * 0.1,
    align: "right",
  });
  doc.text("Total", left + contentWidth * 0.8, y + 9, {
    width: contentWidth * 0.18,
    align: "right",
  });

  y += 36;
  for (const item of data.items) {
    const lineTotal = item.unitPrice * item.quantity;
    const rowHeight = item.note ? 40 : 30;

    doc.fillColor(INK).font("Helvetica-Bold").fontSize(10);
    doc.text(item.name, left + 12, y, { width: contentWidth * 0.46 });
    if (item.note) {
      doc
        .fillColor(MUTED)
        .font("Helvetica")
        .fontSize(8)
        .text(item.note, left + 12, y + 14, { width: contentWidth * 0.46 });
    }

    doc.fillColor(INK).font("Helvetica").fontSize(9);
    doc.text(money(item.unitPrice), left + contentWidth * 0.48, y, {
      width: contentWidth * 0.18,
      align: "right",
    });
    doc.text(String(item.quantity), left + contentWidth * 0.68, y, {
      width: contentWidth * 0.1,
      align: "right",
    });
    doc.font("Helvetica-Bold").text(money(lineTotal), left + contentWidth * 0.8, y, {
      width: contentWidth * 0.18,
      align: "right",
    });

    y += rowHeight;
    doc
      .moveTo(left, y - 6)
      .lineTo(right, y - 6)
      .strokeColor(LINE)
      .lineWidth(0.7)
      .stroke();
  }

  // Note (left) + totals (right)
  y += 10;
  doc.fillColor(INK).font("Helvetica-Bold").fontSize(10).text("Note:", left, y);
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text("Payment received in full.", left, y + 16)
    .text(
      `Payment: ${paymentDisplay(data.paymentMethod)} · ${
        data.method === "pickup" ? "Pickup" : "Delivery"
      }${data.servedBy ? ` · Served by ${data.servedBy}` : ""}`,
      left,
      y + 30,
      { width: contentWidth * 0.5 },
    );

  const totalsX = left + contentWidth * 0.55;
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text("SUBTOTAL", totalsX, y, { width: contentWidth * 0.2, align: "right" });
  doc
    .fillColor(INK)
    .font("Helvetica-Bold")
    .text(money(data.subtotal), totalsX + contentWidth * 0.2, y, {
      width: contentWidth * 0.25,
      align: "right",
    });

  let totalsOffset = 16;
  if (data.shipping > 0) {
    doc
      .fillColor(MUTED)
      .font("Helvetica")
      .fontSize(9)
      .text("SHIPPING", totalsX, y + totalsOffset, {
        width: contentWidth * 0.2,
        align: "right",
      });
    doc
      .fillColor(INK)
      .font("Helvetica-Bold")
      .text(money(data.shipping), totalsX + contentWidth * 0.2, y + totalsOffset, {
        width: contentWidth * 0.25,
        align: "right",
      });
    totalsOffset += 16;
  }

  const totalBoxY = y + totalsOffset + 8;
  doc
    .roundedRect(totalsX - 8, totalBoxY, contentWidth * 0.45 + 8, 30, 4)
    .fill(BRAND);
  doc
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("TOTAL DUE", totalsX, totalBoxY + 9, { width: contentWidth * 0.18 });
  doc.text(money(data.total), totalsX + contentWidth * 0.16, totalBoxY + 9, {
    width: contentWidth * 0.26,
    align: "right",
  });

  // Thank you
  y = Math.max(totalBoxY + 52, y + 70);
  doc
    .fillColor(BRAND)
    .font("Helvetica-Bold")
    .fontSize(15)
    .text("Thank you for your Business", left, y, {
      width: contentWidth,
      align: "center",
    });

  // Warranty box
  y += 28;
  doc.roundedRect(left, y, contentWidth, 118, 8).fill(BOX);
  doc
    .fillColor(INK)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("Warranty: 3 months", left + 16, y + 14);
  doc.font("Helvetica-Bold").fontSize(9).text("N.B:", left + 16, y + 34);
  doc
    .font("Helvetica")
    .fillColor(MUTED)
    .fontSize(9)
    .text(
      [
        "• No Warranty of keyboard.",
        "• No Warranty of Screen.",
        "• Battery Warranty is 1 Week.",
        "• Refund is not Applicable.",
        "• No Warranty for MotherBoard.",
      ].join("\n"),
      left + 16,
      y + 48,
      { width: contentWidth - 32, lineGap: 2 },
    );

  // Footer
  y += 138;
  doc
    .moveTo(left, y)
    .lineTo(right, y)
    .strokeColor(LINE)
    .lineWidth(0.8)
    .stroke();

  y += 14;
  const col = contentWidth / 3;
  doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(8).text("Questions?", left, y);
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(8)
    .text(`Email us: ${data.company.email}`, left, y + 12, { width: col - 8 })
    .text(`Call us: ${data.company.phones[0] || ""}`, left, y + 24, { width: col - 8 });

  doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(8).text("Payment Info", left + col, y);
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(8)
    .text(paymentDisplay(data.paymentMethod), left + col, y + 12)
    .text(data.paymentLabel || "Paid in full", left + col, y + 24, { width: col - 8 });

  doc
    .fillColor(BRAND)
    .font("Helvetica-Bold")
    .fontSize(8)
    .text("Terms & Conditions", left + col * 2, y);
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(7.5)
    .text(
      "Goods sold are not returnable unless defective. Please retain this receipt for warranty claims.",
      left + col * 2,
      y + 12,
      { width: col - 4 },
    );

  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text(`Receipt #${data.receiptNumber}`, left, y + 56, {
      width: contentWidth,
      align: "center",
    });

  doc
    .fillColor(MUTED)
    .fontSize(8)
    .text(`Order ${data.orderId}`, left, y + 70, {
      width: contentWidth,
      align: "center",
    });

  doc.end();

  return await new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
}

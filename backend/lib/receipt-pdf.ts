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
  items: ReceiptItem[];
  subtotal: number;
  shipping: number;
  total: number;
  company: StoreCompany;
};

const BRAND = "#5b2d8e";
const INK = "#1f1630";
const MUTED = "#6b6280";
const LINE = "#e6e0ef";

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
  return method || "Online";
}

export function buildReceiptNumber(orderId: string) {
  const digits = orderId.replace(/\D/g, "").slice(-6) || "1";
  return digits.padStart(6, "0");
}

export async function generateReceiptPdf(data: ReceiptData): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "A4",
    margin: 42,
    info: {
      Title: `Receipt #${data.receiptNumber}`,
      Author: data.company.name,
      Subject: `SmartLink order ${data.orderId}`,
    },
  });

  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));

  const pageWidth = doc.page.width;
  const left = 42;
  const right = pageWidth - 42;
  const contentWidth = right - left;

  // Brand mark + header
  doc.circle(left + 10, 56, 11).fill(BRAND);
  doc
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("S", left + 6.5, 50.5);

  doc
    .fillColor(BRAND)
    .font("Helvetica-Bold")
    .fontSize(22)
    .text(data.company.shortName || "smartlink", left + 28, 48, { continued: false });

  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text(data.company.location || "Rwanda", left + 28, 76)
    .text(data.company.phones[0] || "", left + 28, 88);

  doc
    .fillColor(BRAND)
    .font("Helvetica-Bold")
    .fontSize(28)
    .text("RECEIPT", left, 48, { width: contentWidth, align: "right" });

  doc
    .fillColor(INK)
    .font("Helvetica")
    .fontSize(10)
    .text(formatDate(data.date), left, 84, { width: contentWidth, align: "right" });

  // Customer block
  const toY = 118;
  doc
    .fillColor(MUTED)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("To", left + contentWidth * 0.55, toY, { width: contentWidth * 0.45, align: "right" });
  doc
    .fillColor(INK)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(data.customerName.toUpperCase(), left + contentWidth * 0.45, toY + 14, {
      width: contentWidth * 0.55,
      align: "right",
    });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(MUTED)
    .text(data.customerPhone || "—", left + contentWidth * 0.45, toY + 30, {
      width: contentWidth * 0.55,
      align: "right",
    })
    .text(data.customerEmail || "—", left + contentWidth * 0.45, toY + 42, {
      width: contentWidth * 0.55,
      align: "right",
    });

  // Items table header
  let y = 180;
  doc.rect(left, y, contentWidth, 26).fill(BRAND);
  doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9);
  doc.text("Items Description", left + 10, y + 8, { width: contentWidth * 0.46 });
  doc.text("Unit Price", left + contentWidth * 0.48, y + 8, {
    width: contentWidth * 0.18,
    align: "right",
  });
  doc.text("Qnt", left + contentWidth * 0.68, y + 8, {
    width: contentWidth * 0.1,
    align: "right",
  });
  doc.text("Total", left + contentWidth * 0.8, y + 8, {
    width: contentWidth * 0.18,
    align: "right",
  });

  y += 34;
  for (const item of data.items) {
    const lineTotal = item.unitPrice * item.quantity;
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(10);
    doc.text(item.name, left + 10, y, { width: contentWidth * 0.46 });
    if (item.note) {
      doc.fillColor(MUTED).font("Helvetica").fontSize(8).text(item.note, left + 10, y + 13, {
        width: contentWidth * 0.46,
      });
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
    y += item.note ? 36 : 28;
    doc
      .moveTo(left, y - 6)
      .lineTo(right, y - 6)
      .strokeColor(LINE)
      .lineWidth(0.6)
      .stroke();
  }

  // Totals + payment note
  y += 8;
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text("Payment received in full", left, y)
    .text(
      `Payment: ${paymentDisplay(data.paymentMethod)} · ${data.method === "pickup" ? "Pickup" : "Delivery"}`,
      left,
      y + 12,
    );

  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text("SUBTOTAL", left + contentWidth * 0.55, y, {
      width: contentWidth * 0.2,
      align: "right",
    });
  doc
    .fillColor(INK)
    .font("Helvetica-Bold")
    .text(money(data.subtotal), left + contentWidth * 0.76, y, {
      width: contentWidth * 0.24,
      align: "right",
    });

  if (data.shipping > 0) {
    doc
      .fillColor(MUTED)
      .font("Helvetica")
      .fontSize(9)
      .text("SHIPPING", left + contentWidth * 0.55, y + 14, {
        width: contentWidth * 0.2,
        align: "right",
      });
    doc
      .fillColor(INK)
      .font("Helvetica-Bold")
      .text(money(data.shipping), left + contentWidth * 0.76, y + 14, {
        width: contentWidth * 0.24,
        align: "right",
      });
  }

  const totalY = y + (data.shipping > 0 ? 34 : 20);
  doc.roundedRect(left + contentWidth * 0.52, totalY, contentWidth * 0.48, 28, 6).fill(BRAND);
  doc
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("TOTAL DUE", left + contentWidth * 0.55, totalY + 9, {
      width: contentWidth * 0.18,
    });
  doc.text(money(data.total), left + contentWidth * 0.72, totalY + 9, {
    width: contentWidth * 0.25,
    align: "right",
  });

  // Thank you + warranty
  y = totalY + 56;
  doc
    .fillColor(BRAND)
    .font("Helvetica-Bold")
    .fontSize(14)
    .text("Thank you for your Business", left, y, {
      width: contentWidth,
      align: "center",
    });

  y += 28;
  doc.roundedRect(left, y, contentWidth, 108, 8).strokeColor(LINE).lineWidth(1).stroke();
  doc
    .fillColor(INK)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("Warranty: 3 months", left + 14, y + 12);
  doc.font("Helvetica-Bold").fontSize(9).text("N.B:", left + 14, y + 30);
  doc
    .font("Helvetica")
    .fillColor(MUTED)
    .fontSize(9)
    .text(
      [
        "• No Warranty of keyboard",
        "• No Warranty of Screen",
        "• Battery Warranty is 1 Week",
        "• Refund is not Applicable",
        "• No Warranty for MotherBoard",
      ].join("\n"),
      left + 14,
      y + 44,
      { width: contentWidth - 28, lineGap: 2 },
    );

  // Footer
  y += 128;
  doc
    .moveTo(left, y)
    .lineTo(right, y)
    .strokeColor(LINE)
    .lineWidth(0.8)
    .stroke();
  y += 12;
  const col = contentWidth / 3;
  doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(8).text("Questions?", left, y);
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(8)
    .text(`Email: ${data.company.email}`, left, y + 12)
    .text(`Call: ${data.company.phones[0] || ""}`, left, y + 24);

  doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(8).text("Payment Info", left + col, y);
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(8)
    .text(paymentDisplay(data.paymentMethod), left + col, y + 12)
    .text(data.paymentLabel || "Paid in full", left + col, y + 24);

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
    .text(`Receipt #${data.receiptNumber}`, left, y + 58, {
      width: contentWidth,
      align: "center",
    });

  doc.end();

  return await new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
}

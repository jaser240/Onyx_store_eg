import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Download, Printer, CheckCircle } from "lucide-react";

export interface InvoiceData {
  orderId: string;
  date: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  address: string;
  items: Array<{
    name: string;
    size: string;
    color: string;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
  discountAmount?: number;
  couponCode?: string;
  pointsDiscount?: number;
  depositAmount?: number;
  total: number;
  affiliateName?: string;
}

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoiceData | null;
}

export function InvoiceModal({ isOpen, onClose, invoice }: InvoiceModalProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const w = window.open("", "_blank", "width=800,height=900");
    if (!w) return;
    w.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8" />
        <title>فاتورة ONYX - ${invoice?.orderId}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; color: #111; direction: rtl; }
          .invoice-wrap { max-width: 700px; margin: 0 auto; padding: 40px 30px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #000; padding-bottom: 24px; margin-bottom: 28px; }
          .brand { font-size: 32px; font-weight: 900; letter-spacing: 0.2em; }
          .invoice-meta { text-align: left; }
          .invoice-meta p { font-size: 13px; color: #555; margin-bottom: 4px; }
          .invoice-meta strong { color: #111; font-weight: 700; }
          .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; font-weight: 700; margin-bottom: 8px; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 28px; }
          .info-box { background: #f9f9f9; padding: 14px 16px; }
          .info-box p { font-size: 13px; color: #444; margin-bottom: 3px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
          th { background: #111; color: #fff; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; padding: 10px 14px; text-align: right; font-weight: 700; }
          td { padding: 10px 14px; font-size: 13px; border-bottom: 1px solid #eee; }
          tr:last-child td { border-bottom: none; }
          .totals { background: #f9f9f9; padding: 16px 20px; margin-bottom: 24px; }
          .total-row { display: flex; justify-content: space-between; font-size: 13px; padding: 4px 0; }
          .total-row.final { border-top: 2px solid #000; margin-top: 8px; padding-top: 10px; font-size: 16px; font-weight: 900; }
          .footer { text-align: center; border-top: 1px solid #eee; padding-top: 20px; color: #888; font-size: 12px; }
          .badge { background: #000; color: #fff; font-size: 10px; font-weight: 900; letter-spacing: 0.1em; padding: 3px 8px; display: inline-block; text-transform: uppercase; }
          .status-badge { background: #16a34a; color: #fff; font-size: 10px; font-weight: 900; padding: 3px 10px; display: inline-block; text-transform: uppercase; letter-spacing: 0.1em; }
          @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        </style>
      </head>
      <body>
        <div class="invoice-wrap">
          ${content}
        </div>
      </body>
      </html>
    `);
    w.document.close();
    setTimeout(() => { w.print(); }, 400);
  };

  if (!invoice) return null;

  const invoiceContent = (
    <div ref={printRef}>
      <div className="header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "3px solid #000", paddingBottom: "24px", marginBottom: "28px" }}>
        <div>
          <div className="brand" style={{ fontSize: "32px", fontWeight: 900, letterSpacing: "0.2em" }}>ONYX</div>
          <div style={{ fontSize: "11px", color: "#888", marginTop: "4px", textTransform: "uppercase", letterSpacing: "0.1em" }}>Fashion Store Egypt</div>
        </div>
        <div style={{ textAlign: "left" }}>
          <div className="status-badge" style={{ background: "#16a34a", color: "#fff", fontSize: "10px", fontWeight: 900, padding: "4px 12px", display: "inline-block", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            ✓ تم الطلب
          </div>
          <p style={{ fontSize: "13px", color: "#555", marginTop: "8px" }}>رقم الطلب: <strong style={{ color: "#111" }}>{invoice.orderId}</strong></p>
          <p style={{ fontSize: "13px", color: "#555" }}>التاريخ: <strong style={{ color: "#111" }}>{new Date(invoice.date).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })}</strong></p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "24px" }}>
        <div style={{ background: "#f9f9f9", padding: "14px 16px" }}>
          <p style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.12em", color: "#888", fontWeight: 700, marginBottom: "8px" }}>بيانات العميل</p>
          <p style={{ fontSize: "14px", fontWeight: 700, color: "#111", marginBottom: "3px" }}>{invoice.customerName}</p>
          <p style={{ fontSize: "13px", color: "#555", marginBottom: "3px" }}>{invoice.customerPhone}</p>
        </div>
        <div style={{ background: "#f9f9f9", padding: "14px 16px" }}>
          <p style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.12em", color: "#888", fontWeight: 700, marginBottom: "8px" }}>عنوان التوصيل</p>
          <p style={{ fontSize: "14px", fontWeight: 700, color: "#111", marginBottom: "3px" }}>{invoice.governorate}</p>
          <p style={{ fontSize: "13px", color: "#555" }}>{invoice.address}</p>
        </div>
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "20px" }}>
        <thead>
          <tr>
            <th style={{ background: "#111", color: "#fff", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", padding: "10px 14px", textAlign: "right", fontWeight: 700 }}>المنتج</th>
            <th style={{ background: "#111", color: "#fff", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", padding: "10px 14px", textAlign: "center", fontWeight: 700 }}>الكمية</th>
            <th style={{ background: "#111", color: "#fff", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.1em", padding: "10px 14px", textAlign: "left", fontWeight: 700 }}>السعر</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, i) => (
            <tr key={i} style={{ borderBottom: i < invoice.items.length - 1 ? "1px solid #eee" : "none" }}>
              <td style={{ padding: "10px 14px" }}>
                <p style={{ fontWeight: 700, fontSize: "14px", color: "#111" }}>{item.name}</p>
                <p style={{ fontSize: "12px", color: "#888", marginTop: "2px" }}>{item.size && `المقاس: ${item.size}`}{item.color && ` · اللون: ${item.color}`}</p>
              </td>
              <td style={{ padding: "10px 14px", textAlign: "center", fontSize: "14px", fontWeight: 700 }}>{item.quantity}</td>
              <td style={{ padding: "10px 14px", textAlign: "left", fontSize: "14px", fontWeight: 700 }}>{(item.price * item.quantity).toLocaleString()} EGP</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ background: "#f9f9f9", padding: "16px 20px", marginBottom: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "4px 0", color: "#555" }}>
          <span>المجموع الفرعي</span>
          <span style={{ fontWeight: 700, color: "#111" }}>{invoice.subtotal.toLocaleString()} EGP</span>
        </div>
        {(invoice.discountAmount || 0) > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "4px 0", color: "#16a34a" }}>
            <span>خصم الكوبون {invoice.couponCode && `(${invoice.couponCode})`}</span>
            <span style={{ fontWeight: 700 }}>- {invoice.discountAmount?.toLocaleString()} EGP</span>
          </div>
        )}
        {(invoice.pointsDiscount || 0) > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "4px 0", color: "#7c3aed" }}>
            <span>خصم النقاط</span>
            <span style={{ fontWeight: 700 }}>- {invoice.pointsDiscount?.toLocaleString()} EGP</span>
          </div>
        )}
        {(invoice.depositAmount || 0) > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "4px 0", color: "#d97706" }}>
            <span>العربون المطلوب</span>
            <span style={{ fontWeight: 700 }}>{invoice.depositAmount?.toLocaleString()} EGP</span>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #111", marginTop: "10px", paddingTop: "10px", fontSize: "18px", fontWeight: 900 }}>
          <span>الإجمالي النهائي</span>
          <span>{invoice.total.toLocaleString()} EGP</span>
        </div>
      </div>

      {invoice.affiliateName && invoice.affiliateName !== "بدون مسوق" && (
        <div style={{ fontSize: "12px", color: "#888", marginBottom: "16px" }}>
          المسوق: <strong style={{ color: "#111" }}>{invoice.affiliateName}</strong>
        </div>
      )}

      <div style={{ textAlign: "center", borderTop: "1px solid #eee", paddingTop: "20px", color: "#888", fontSize: "12px" }}>
        <p style={{ marginBottom: "4px" }}>شكرًا لتسوقك من <strong>ONYX Store</strong> 🖤</p>
        <p>للتواصل: wa.me/201214540380</p>
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[300] flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.25 }}
            className="bg-white w-full max-w-2xl relative max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-black/10 bg-black text-white sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <CheckCircle size={18} className="text-green-400" />
                <h2 className="font-black uppercase tracking-widest text-sm">فاتورة طلبك</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 text-xs font-black uppercase tracking-widest transition-colors"
                >
                  <Download size={13} />
                  تحميل PDF
                </button>
                <button onClick={onClose} className="text-white/50 hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-6 md:p-8" dir="rtl">
              {invoiceContent}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

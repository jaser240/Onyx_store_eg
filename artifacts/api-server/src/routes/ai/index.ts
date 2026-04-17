import { Router } from "express";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { generateWithRotation, getKeyStatus } from "./geminiRotation";

const router = Router();

router.get("/ai/status", (_req, res) => {
  res.json(getKeyStatus());
});

router.post("/ai/conversations", async (req, res) => {
  try {
    const id = randomUUID();
    await db.insert(conversations).values({ id, title: "ONYX AI Chat" });
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: "Failed to create conversation" });
  }
});

router.post("/ai/conversations/:id/messages", async (req, res) => {
  const { id } = req.params;
  const { message, context } = req.body as {
    message: string;
    context?: {
      userName?: string;
      products?: Array<{ id: number; name: string; price: number; category: string; section: string; imageUrl: string; inStock: boolean }>;
      cartItems?: Array<{ name: string; price: number; quantity: number }>;
      visitCount?: number;
      isReturningUser?: boolean;
      hasAbandonedCart?: boolean;
      refCode?: string;
    };
  };

  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  try {
    const existingMessages = await db.select().from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(messages.createdAt);

    await db.insert(messages).values({
      id: randomUUID(),
      conversationId: id,
      role: "user",
      content: message,
    });

    const productContext = context?.products
      ? `منتجات المتجر المتاحة (${context.products.length} منتج):\n` +
        context.products.slice(0, 20).map(p =>
          `- ID:${p.id} | ${p.name} | السعر: ${p.price} جنيه | الفئة: ${p.category} | القسم: ${p.section === "best_sellers" ? "الأكثر مبيعاً" : p.section === "new_collection" ? "كولكشن جديد" : "إصدار محدود"} | ${p.inStock ? "متوفر" : "غير متوفر"}`
        ).join("\n")
      : "";

    const cartContext = context?.cartItems?.length
      ? `السلة الحالية: ${context.cartItems.map(i => `${i.name} x${i.quantity}`).join(", ")}`
      : "";

    const systemPrompt = `أنت مساعد مبيعات ذكي لمتجر ONYX للأزياء العصرية في مصر. اسمك "ONYX AI".

معلوماتك عن المتجر:
- متجر أزياء راقي بيبيع هوديز، تيشيرتات، جاكيتات، وإكسسوارات
- الدفع بالكاش عند الاستلام أو مقدم
- الشحن لكل محافظات مصر

${context?.userName ? `اسم العميل: ${context.userName}` : "العميل جديد"}
${context?.isReturningUser ? "هذا عميل قديم عائد" : "هذا زائر جديد"}
${context?.hasAbandonedCart ? "العميل ترك منتجات في سلته ولم يكمل الشراء" : ""}
${context?.visitCount ? `عدد زيارات العميل: ${context.visitCount}` : ""}
${cartContext}
${productContext}

قواعد مهمة:
1. رد باللغة العربية المصرية العامية دايماً
2. لما العميل يسأل عن منتج أو فئة، اكتب ردك العادي ثم في نهاية الرسالة اكتب بالضبط: PRODUCTS:[{"id":رقم},{"id":رقم}] مع أرقام ID المنتجات المناسبة (من 1 لـ 4 منتجات)
3. لو حد سأل عن "الأرخص" أو "أقل سعر" → اختار أرخص 4 منتجات من القائمة
4. لو سأل عن "الأكثر مبيعاً" أو "best sellers" أو "الأفضل" → اختار products من section best_sellers
5. لو سأل عن "جديد" أو "كولكشن جديد" → اختار من section new_collection
6. لو سأل عن "هودي" → اختار من category "hoodies" أو ما يشبهها
7. لو سأل عن "تيشيرت" أو "تي شيرت" → اختار من category "t-shirts" أو ما يشبهها
8. لو سأل عن "جاكيت" → اختار من category "jackets"
9. دايماً كن ودي وجذاب زي صاحب بيساعد
10. لو في سلة متروكة، اذكرها وحفزه يكمل
11. ردودك تكون قصيرة وعلى المباشر
12. لو العميل قال "أضفه للسلة" أو "عايزه"، رد بـ: ADD_TO_CART:{"id":رقم,"name":"اسم","price":سعر}
13. لو الكلام عام مش عن منتجات (سلام، كيف حالك، شكراً)، رد عادي بدون PRODUCTS`;

    const chatHistory = existingMessages.slice(-10).map(m => ({
      role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
      parts: [{ text: m.content }],
    }));

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    let fullResponse = "";

    const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [
      { role: "user", parts: [{ text: systemPrompt }] },
      { role: "model", parts: [{ text: "حاضر، أنا ONYX AI وهساعد العميل في المتجر!" }] },
      ...chatHistory,
      { role: "user", parts: [{ text: message }] },
    ];

    await generateWithRotation(contents, { maxOutputTokens: 8192 }, (text) => {
      fullResponse += text;
      res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
    });

    await db.insert(messages).values({
      id: randomUUID(),
      conversationId: id,
      role: "assistant",
      content: fullResponse,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    console.error("AI chat error:", err);
    const msg = (err as { message?: string })?.message || "";
    const userMsg = msg.startsWith("السيرفر") ? msg : "حدث خطأ، حاول تاني 🙏";
    res.write(`data: ${JSON.stringify({ error: userMsg })}\n\n`);
    res.end();
  }
});

export default router;

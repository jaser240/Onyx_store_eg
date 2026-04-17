import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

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
2. لما العميل يسأل عن منتج، رد بـ JSON خاص: اكتب كلامك العادي ثم في السطر التالي اكتب بالضبط: PRODUCTS:[{"id":...}] مع أرقام ID المنتجات المناسبة
3. لو مش متأكد من أي منتج، اسأل تسأل العميل يوضح أكتر
4. لو حد سأل عن "الأرخص" أو "أقل سعر" → اختار المنتجات بسعر أقل
5. لو سأل عن "الأكثر مبيعاً" أو "best sellers" → اختار products من section best_sellers
6. لو سأل عن "جديد" أو "كولكشن جديد" → اختار من section new_collection
7. دايماً كن ودي وجذاب زي صاحب يساعد
8. لو في سلة متروكة، اذكرها وحفزه يكمل
9. ردودك تكون قصيرة وعلى المباشر - مش محتاج تطول في الكلام
10. لو العميل قال "أضفه للسلة" أو "عايزه"، رد بـ: ADD_TO_CART:{"id":...,"name":"...","price":...} 

الردود الترحيبية:
- لو الرسالة الأولى، رحب بالعميل بطريقة جامدة
- لو عميل قديم عائد، اذكر إنه عائد وسألم عليه`;

    const chatMessages = [
      { role: "system" as const, content: systemPrompt },
      ...existingMessages.slice(-10).map(m => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      { role: "user" as const, content: message },
    ];

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    let fullResponse = "";

    const stream = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 400,
      messages: chatMessages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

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
    res.write(`data: ${JSON.stringify({ error: "حدث خطأ، حاول تاني" })}\n\n`);
    res.end();
  }
});

export default router;

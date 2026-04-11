import { useState } from "react";
import { motion } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function Help() {
  return (
    <div className="min-h-screen bg-black text-white pt-32 pb-24 px-6">
      <div className="max-w-3xl mx-auto">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-5xl md:text-7xl font-black uppercase tracking-widest mb-16"
        >
          Support
        </motion.h1>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Accordion type="single" collapsible className="w-full space-y-6">
            <AccordionItem value="item-1" className="border-white/20">
              <AccordionTrigger className="text-xl font-bold uppercase tracking-wider hover:no-underline hover:text-gray-300">
                How do I place an order?
              </AccordionTrigger>
              <AccordionContent className="text-gray-400 text-lg leading-relaxed pt-4">
                Clicking "اطلب دلوقتي" (Order Now) on any product will open WhatsApp with a pre-filled message containing your selected item and its price. Simply send the message, and our concierge team will confirm your details, location, and arrange delivery.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-2" className="border-white/20">
              <AccordionTrigger className="text-xl font-bold uppercase tracking-wider hover:no-underline hover:text-gray-300">
                What payment methods do you accept?
              </AccordionTrigger>
              <AccordionContent className="text-gray-400 text-lg leading-relaxed pt-4">
                We currently operate exclusively on a Cash on Delivery (COD) basis. You only pay when you receive your items and are completely satisfied with the quality.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-3" className="border-white/20">
              <AccordionTrigger className="text-xl font-bold uppercase tracking-wider hover:no-underline hover:text-gray-300">
                How long does shipping take?
              </AccordionTrigger>
              <AccordionContent className="text-gray-400 text-lg leading-relaxed pt-4">
                Standard delivery takes 2-4 business days within Cairo and Alexandria, and 4-7 business days for other governorates. Limited Edition drops may have specific shipping timelines noted on their product pages.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-4" className="border-white/20">
              <AccordionTrigger className="text-xl font-bold uppercase tracking-wider hover:no-underline hover:text-gray-300">
                What is your returns policy?
              </AccordionTrigger>
              <AccordionContent className="text-gray-400 text-lg leading-relaxed pt-4">
                We accept returns within 14 days of delivery. Items must be unworn, unwashed, and have all original ONYX tags attached. Contact us via WhatsApp to initiate a return. Please note that Limited Edition items are final sale.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="item-5" className="border-white/20">
              <AccordionTrigger className="text-xl font-bold uppercase tracking-wider hover:no-underline hover:text-gray-300">
                Who is the shadow creature?
              </AccordionTrigger>
              <AccordionContent className="text-gray-400 text-lg leading-relaxed pt-4">
                Your personal guide through the darkness. The creature evolves as you collect more ONYX pieces. Treat it well.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </motion.div>

        <div className="mt-24 pt-12 border-t border-white/20 text-center">
          <p className="text-gray-500 mb-6">Still need help?</p>
          <a 
            href="https://wa.me/201000000000" 
            target="_blank" 
            rel="noreferrer"
            className="inline-block border-2 border-white px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
          >
            Contact Concierge
          </a>
        </div>
      </div>
    </div>
  );
}

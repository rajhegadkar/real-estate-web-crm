"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

export function FloatingWhatsApp() {
  const { triggerWhatsAppEnquiry } = useStore();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 280);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.85, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 12 }}
          transition={{ duration: 0.25 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => triggerWhatsAppEnquiry({ property: null })}
          aria-label="Enquire on WhatsApp Business"
          className="fixed right-4 bottom-4 z-40 flex cursor-pointer items-center gap-2.5 rounded-full border border-[#C5A059]/45 bg-[#0D0D0F] p-2.5 text-xs font-semibold text-white shadow-2xl transition hover:border-[#25D366] sm:right-6 sm:bottom-6 sm:px-4 sm:py-2.5"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#25D366] text-[#0D0D0F]">
            <MessageCircle className="h-4 w-4" />
          </span>
          <span className="hidden sm:inline">WhatsApp Advisor</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

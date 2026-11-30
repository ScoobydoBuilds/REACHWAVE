"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Minus, Plus } from "lucide-react";

interface FaqItem {
  id: string;
  tag: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "meta-safe",
    tag: "Account Safety",
    question: "Will using Reachwave get my Instagram account flagged?",
    answer:
      "No. Reachwave integrates exclusively with Meta’s official Instagram Graph API and webhook private-reply endpoints. We never use unofficial scrapers, password sharing, or browser automation.",
  },
  {
    id: "no-fb-page",
    tag: "Setup",
    question: "Do I need a Facebook Page to connect Instagram?",
    answer:
      "No Facebook Page is required. As long as you have an Instagram Professional (Creator or Business) account, you can authorize directly via Instagram OAuth in under a minute.",
  },
  {
    id: "duplicate-protection",
    tag: "Reliability",
    question: "What stops Reachwave from sending duplicate DMs?",
    answer:
      "Each incoming comment webhook acquires an atomic 1-DM-per-comment reply lock before dispatching. You can also configure per-user cooldown windows so repeat commenters aren’t spammed.",
  },
  {
    id: "post-targeting",
    tag: "Targeting",
    question: "Can I run rules on one specific Reel instead of my whole profile?",
    answer:
      "Yes. Pin custom DM flows to individual Reels or launch posts, or set global fallback rules across all posts with deterministic priority scoring.",
  },
  {
    id: "match-modes",
    tag: "Rules",
    question: "Which keyword matching modes are supported?",
    answer:
      "You can match exact phrases, whole words (like pricing or link), partial substrings, or every comment. Add exclude keywords to prevent unwanted words from triggering a reply.",
  },
  {
    id: "speed",
    tag: "Delivery",
    question: "How fast are automated DMs sent after someone comments?",
    answer:
      "Meta streams comment webhooks straight to Reachwave in real time, allowing matched replies to be evaluated and delivered straight to the commenter’s DM inbox in under a second.",
  },
];

export function ReachwaveFaq() {
  const [openId, setOpenId] = useState<string>("meta-safe");
  const prefersReducedMotion = useReducedMotion();

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? "" : id));
  };

  return (
    <div className="flex flex-col gap-3">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openId === item.id;
        return (
          <motion.div
            key={item.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.42, delay: idx * 0.045, ease: [0.22, 1, 0.36, 1] }}
            className={`overflow-hidden rounded-[22px] border border-black transition-colors duration-200 ${
              isOpen ? "bg-[#dceeff]" : "bg-white hover:bg-[#f5f9ff]"
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${item.id}`}
              onClick={() => toggleItem(item.id)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
            >
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <span className="inline-flex shrink-0 items-center rounded-full border border-black bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
                  0{idx + 1} &bull; {item.tag}
                </span>
                <span className="text-[15px] font-bold leading-snug text-black sm:text-[17px]">
                  {item.question}
                </span>
              </div>

              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black transition-colors ${
                  isOpen ? "bg-black text-white" : "bg-white text-black"
                }`}
                aria-hidden="true"
              >
                {isOpen ? (
                  <Minus className="h-4 w-4 stroke-[2.4]" />
                ) : (
                  <Plus className="h-4 w-4 stroke-[2.4]" />
                )}
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={`faq-panel-${item.id}`}
                  initial={
                    prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { height: "auto", opacity: 1 }
                  }
                  exit={
                    prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                  }
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="border-t border-black/15 px-5 pt-3 pb-5 sm:px-6">
                    <p className="max-w-[68ch] text-[14px] font-medium leading-relaxed text-black/85 sm:text-[15px]">
                      {item.answer}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

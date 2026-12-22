"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";

export interface SeoFaqItem {
  id: string;
  question: string;
  answer: string;
}

export function SeoFaqAccordion({ items }: { items: SeoFaqItem[] }) {
  const [openId, setOpenId] = useState<string>(items[0]?.id ?? "");

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openId === item.id;
        return (
          <div
            key={item.id}
            className={`overflow-hidden rounded-[22px] border border-black transition-colors duration-200 ${
              isOpen ? "bg-[#dceeff]" : "bg-white hover:bg-[#f5f9ff]"
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`seo-faq-${item.id}`}
              onClick={() => setOpenId((prev) => (prev === item.id ? "" : item.id))}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
            >
              <span className="text-[15px] font-bold leading-snug text-black sm:text-[17px]">
                <span className="mr-2 text-xs font-extrabold text-black/45">
                  0{idx + 1}
                </span>
                {item.question}
              </span>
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
            <div
              id={`seo-faq-${item.id}`}
              className={isOpen ? "border-t border-black/15 px-5 pt-3 pb-5 sm:px-6" : "hidden"}
            >
              <p className="max-w-[70ch] text-[14px] font-medium leading-relaxed text-black/80 sm:text-[15px]">
                {item.answer}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

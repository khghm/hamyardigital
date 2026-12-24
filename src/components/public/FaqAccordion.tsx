import { Plus } from "lucide-react";

export type FaqItem = { id: string; question: string; answer: string; category?: string };

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, i) => (
        <details key={item.id} className="faq-item group py-1" name="faq">
          <summary className="flex items-start justify-between gap-4 py-5 text-start">
            <span className="flex items-start gap-3.5">
              <span className="mt-1 font-display text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-[0.98rem] font-semibold leading-7 text-ink group-hover:text-signal md:text-[1.05rem]">
                {item.question}
              </span>
            </span>
            <span className="faq-plus mt-1 grid size-7 shrink-0 place-items-center rounded-full border border-line text-ink" aria-hidden="true">
              <Plus className="size-4" />
            </span>
          </summary>
          <div className="pb-6 ps-8 pe-8 text-sm leading-8 text-ink-3 md:text-[0.95rem]">
            {item.answer}
          </div>
        </details>
      ))}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

type Props = {
  id: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
};

const labels: Record<string, string> = {
  single: "Single",
  multiple: "Multiple",
  partial: "Partial upload",
  url: "URL import",
  none: "None",
  extension: "Extension",
  category: "Category",
  both: "Category and extension",
  all: "All files",
  media: "Media",
  images: "Images",
  documents: "Documents",
  global: "Global",
  perExtension: "Per extension",
};

const displayLabel = (value: string) => labels[value] ?? value;

export default function PlaygroundSelect({ id, value, options, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const selected = Math.max(0, options.indexOf(value));

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, id, open]);

  const choose = (index: number) => {
    onChange(options[index]);
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div ref={wrapper} className={`relative ${open ? "z-30" : ""}`}>
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={`${id}-options`}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        className="flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5 text-left text-sm text-white"
        onClick={() => { setActive(selected); setOpen(current => !current); }}
        onBlur={() => setOpen(false)}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) { setActive(selected); setOpen(true); }
            else setActive(index => (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
          } else if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            setOpen(true);
            setActive(event.key === "Home" ? 0 : options.length - 1);
          } else if (event.key === "Escape") {
            setOpen(false);
          } else if ((event.key === "Enter" || event.key === " ") && open) {
            event.preventDefault();
            choose(active);
          } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const index = options.findIndex(option => displayLabel(option).toLowerCase().startsWith(event.key.toLowerCase()));
            if (index >= 0) { event.preventDefault(); setActive(index); setOpen(true); }
          }
        }}
      >
        <span className="truncate">{displayLabel(value)}</span>
        <ChevronDown size={16} aria-hidden className={`shrink-0 text-text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={`${id}-options`} role="listbox" aria-labelledby={id}
          className="absolute left-0 right-0 top-full mt-1 max-h-60 overflow-auto rounded-xl border border-white/15 bg-[#10130b] p-1 shadow-xl shadow-black/60">
          {options.map((option, index) => (
            <div key={option} id={`${id}-option-${index}`} role="option" aria-selected={value === option}
              onMouseDown={event => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(index)}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${active === index ? "bg-white/10 text-white" : "text-text-muted"} ${value === option ? "text-accent" : ""}`}>
              {displayLabel(option)}
              {value === option && <Check size={15} aria-hidden />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

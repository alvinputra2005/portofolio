"use client";

import { messages } from "@/data/translations";

import { useEffect, useRef, type CSSProperties } from "react";
import { X } from "lucide-react";

export function Dialog({ open, onClose, title, children, className = "", style }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const copy = messages.en;

  useEffect(() => {
    const element = ref.current;
    if (!element || !open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open]);

  return (
    <dialog
      data-lenis-prevent
      ref={ref}
      className={`portfolio-dialog ${className}`}
      style={style}
      aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}
    >
      {open && <>
        <button className="dialog-close icon-button" aria-label={copy.closeDialog} onClick={onClose}><X size={20} /></button>
        {children}
      </>}
    </dialog>
  );
}

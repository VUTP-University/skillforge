import { useEffect } from "react";
import { createPortal } from "react-dom";

/* Viewport-centred modal overlay.

   Rendered through a portal into <body> on purpose: #root runs a perpetual
   CRT `filter` animation (index.css → crt-body-flicker), and any ancestor
   with a non-`none` filter/transform becomes the containing block for
   `position: fixed` descendants. Rendered in-tree, an overlay would be
   sized and centred against the whole (scrolled) document instead of the
   visible viewport — on a long page it lands far above where the user is.

   Also closes on Escape / backdrop click and locks page scroll while open. */

let openCount = 0;
let savedOverflow = "";

export default function Modal({ onClose, children, zIndex = 9000, blur = 6, dim = 0.75, padding = "1rem", labelledBy }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose?.();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    // Ref-counted so stacked modals don't unlock scroll when the top one closes.
    if (openCount === 0) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    openCount += 1;
    return () => {
      openCount -= 1;
      if (openCount === 0) document.body.style.overflow = savedOverflow;
    };
  }, []);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex,
        background: `rgba(0,0,0,${dim})`,
        backdropFilter: blur ? `blur(${blur}px)` : undefined,
        display: "flex", alignItems: "center", justifyContent: "center",
        padding,
      }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ display: "contents" }}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

"use client";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { Icon } from "./icons";

/** Appears on phones after the user scrolls past the price card. */
export function MobileBuyBar({ slug, name, price }: { slug: string; name: string; price: string | null }) {
  const { scrollY } = useScroll();
  const [show, setShow] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setShow(y > 900));
  return (
    <motion.div initial={false} animate={{ y: show ? 0 : 110 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 px-4 py-3 backdrop-blur-2xl lg:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{name}</p><p className="text-xs text-muted">{price ?? "Check today's price"}</p></div>
        <a href={`/go/r/amazon-in?g=${slug}`} target="_blank" rel="sponsored nofollow noopener" className="btn-primary btn-sm shine">Amazon <Icon.ArrowUpRight size={13} /></a>
        <a href={`/go/r/flipkart?g=${slug}`} target="_blank" rel="sponsored nofollow noopener" className="btn-ghost btn-sm">Flipkart</a>
      </div>
    </motion.div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Briefcase, Loader2, MessageSquare, MoreHorizontal, Share2, UserX } from "lucide-react";
import { Link } from "@/i18n/routing";

interface ProfileVisitorActionsProps {
  onChat: () => void;
  chatDisabled?: boolean;
  chatPending?: boolean;
  chatLabel: string;
  onShare?: () => void;
  shareLabel?: string;
  onBlock: () => void;
  blockDisabled?: boolean;
  blockPending?: boolean;
  blockLabel: string;
  moreLabel?: string;
  openJobsHref?: string;
  openJobsLabel?: string;
}

/**
 * Compact inline action bar for visitor profile headers:
 * [ Primary Chat ]  [ Share Icon ]  [ ... -> Block ]
 */
export function ProfileVisitorActions({
  onChat,
  chatDisabled = false,
  chatPending = false,
  chatLabel,
  onShare,
  shareLabel,
  onBlock,
  blockDisabled = false,
  blockPending = false,
  blockLabel,
  moreLabel = "More options",
  openJobsHref,
  openJobsLabel,
}: ProfileVisitorActionsProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className="flex items-center gap-2.5 w-full md:w-auto">
      <button
        type="button"
        onClick={onChat}
        disabled={chatDisabled || chatPending}
        className="flex-1 md:flex-none md:min-w-[140px] h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-5 rounded-xl flex items-center justify-center gap-2 whitespace-nowrap transition-all active:scale-[0.98] shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {chatPending ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <MessageSquare size={18} />
        )}
        <span>{chatLabel}</span>
      </button>

      {onShare && (
        <button
          type="button"
          onClick={onShare}
          aria-label={shareLabel}
          title={shareLabel}
          className="shrink-0 h-11 w-11 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-foreground/80 hover:text-primary flex items-center justify-center transition-all active:scale-[0.96] cursor-pointer"
        >
          <Share2 size={18} />
        </button>
      )}

      <div className="relative shrink-0" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          disabled={blockDisabled || blockPending}
          aria-label={moreLabel}
          title={moreLabel}
          aria-expanded={menuOpen}
          className="shrink-0 h-11 w-11 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-foreground/70 hover:text-foreground flex items-center justify-center transition-all active:scale-[0.96] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {blockPending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <MoreHorizontal size={18} />
          )}
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute top-full mt-2 end-0 z-50 min-w-[170px] rounded-xl border border-white/10 bg-surface/95 backdrop-blur-md p-1.5 shadow-xl shadow-black/50 space-y-1"
          >
            {openJobsHref && openJobsLabel && (
              <Link
                href={openJobsHref}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-foreground/90 hover:bg-white/10 hover:text-primary transition-colors whitespace-nowrap"
              >
                <Briefcase size={16} className="text-primary" />
                <span>{openJobsLabel}</span>
              </Link>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onBlock();
              }}
              disabled={blockDisabled || blockPending}
              className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <UserX size={16} />
              <span>{blockLabel}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

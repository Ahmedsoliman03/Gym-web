"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { Check, Copy, ExternalLink, Lock, Sparkles } from "lucide-react";
import { api } from "@/utils/axios";

interface WorkspaceMilestone {
  workspaceType: "coach" | "gym_pt" | null;
  status: string;
  qualifiedCount: number;
  pendingCount: number;
  targetCount: number;
  isUnlocked: boolean;
  isActive: boolean;
  isLocked: boolean;
  lockReason: string;
  preLaunch: boolean;
  freeMonths?: number;
  startsAt?: string | null;
  effectiveExpiresAt: string | null;
  referralLink: string;
  workspaceUrl: string | null;
}

interface ReferralSummaryResponse {
  promoCode: string;
  workspaceMilestone?: WorkspaceMilestone;
}

export function ReferralMilestoneCard() {
  const locale = useLocale();
  const isAr = locale === "ar";
  const [copied, setCopied] = useState(false);

  const { data } = useQuery<ReferralSummaryResponse>({
    queryKey: ["referrals", "me"],
    queryFn: async () => {
      const res = await api.get("/api/v1/referrals/referrals/me");
      return res.data;
    },
    staleTime: 60_000,
    retry: false,
  });

  const milestone = data?.workspaceMilestone;
  if (!milestone || !milestone.workspaceType) return null;

  const pct =
    milestone.targetCount > 0
      ? Math.min(100, Math.round((milestone.qualifiedCount / milestone.targetCount) * 100))
      : 100;

  const handleCopy = async () => {
    if (!milestone.referralLink) return;
    await navigator.clipboard.writeText(milestone.referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const freeMonths = milestone.freeMonths ?? 6;
  const formattedStartDate = milestone.startsAt
    ? new Date(milestone.startsAt).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  const title =
    milestone.workspaceType === "coach"
      ? isAr
        ? "نظام إدارة المتدربين الخاص بك"
        : "Your Online Coaching System"
      : isAr
        ? "نظام إدارة الـ PT للجيم"
        : "Your Gym PT System";

  return (
    <div className="mb-6 rounded-2xl border border-white/10 bg-[#161B2B] p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold text-primary">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{title}</span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-gray-300">
            {milestone.isLocked
              ? isAr
                ? "تم إيقاف لوحة التحكم مؤقتاً من قِبل الإدارة."
                : "Dashboard temporarily locked by administration."
              : milestone.isActive
                ? milestone.preLaunch
                  ? isAr
                    ? `تم فتح نظامك! فترة الـ ${freeMonths} شهور المجانية ستبدأ فقط عند الإطلاق الرسمي.`
                    : `Workspace unlocked! Your ${freeMonths} free months start only at official launch.`
                  : isAr
                    ? `نظامك مفعل (${freeMonths} شهور مجانية) ومتاح للدخول مباشرة بنفس حسابك.`
                    : `Your system is active (${freeMonths} free months) and ready with your same GymSpot login.`
                : milestone.isUnlocked && formattedStartDate
                  ? isAr
                    ? `تم فتح نظامك (${freeMonths} شهور مجانية) وسيبدأ التفعيل في ${formattedStartDate}.`
                    : `Workspace unlocked (${freeMonths} free months) and scheduled to start on ${formattedStartDate}.`
                  : isAr
                    ? `ادعُ ${milestone.targetCount} كباتن أو جيمات مفعّلين لفتح ${freeMonths} شهور مجانية.`
                    : `Refer ${milestone.targetCount} qualified coaches or gyms to unlock ${freeMonths} free months.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {milestone.referralLink ? (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0F1A] px-3 py-2 text-xs font-semibold text-gray-200 hover:border-primary/50 transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? (isAr ? "تم النسخ" : "Copied") : isAr ? "نسخ رابط الإحالة" : "Copy Referral Link"}</span>
            </button>
          ) : null}

          {milestone.isActive && milestone.workspaceUrl ? (
            <a
              href={milestone.workspaceUrl}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-black hover:brightness-110 transition-all"
            >
              <span>{isAr ? "افتح النظام" : "Open System"}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : milestone.isLocked ? (
            <span className="inline-flex items-center gap-1 rounded-xl bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-400">
              <Lock className="h-3.5 w-3.5" />
              {isAr ? "مغلق" : "Locked"}
            </span>
          ) : null}
        </div>
      </div>

      {milestone.referralLink ? (
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border border-white/10 bg-[#0B0F1A] px-3 py-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 shrink-0">
            {isAr ? "رابط الإحالة:" : "Referral Link:"}
          </span>
          <code className="text-xs text-primary break-all select-all flex-1" dir="ltr">
            {milestone.referralLink}
          </code>
          <span
            className="inline-flex items-center justify-center rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary shrink-0"
            dir="ltr"
          >
            {milestone.qualifiedCount} / {milestone.targetCount}
          </span>
        </div>
      ) : null}

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
          <span>{isAr ? "الإحالات المؤهلة" : "Qualified Referrals"}</span>
          <span className="font-bold text-white">
            {milestone.qualifiedCount} / {milestone.targetCount}
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#0B0F1A] overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

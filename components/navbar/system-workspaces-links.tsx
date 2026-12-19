"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { Building2, Dumbbell, ExternalLink } from "lucide-react";
import { api } from "@/utils/axios";
import { styles } from "./navbar.styles";

interface WorkspacesSummary {
  coachWorkspace: { brandName: string; url: string; isActive: boolean; isLocked: boolean } | null;
  gymOwnerWorkspace: { gymName: string; url: string; isActive: boolean; isLocked: boolean } | null;
  gymCoachWorkspaces: Array<{ gymId: string; slug: string; gymName: string; url: string }>;
}

export function SystemWorkspacesLinks({ onSelect }: { onSelect: () => void }) {
  const locale = useLocale();
  const isAr = locale === "ar";

  const { data } = useQuery<WorkspacesSummary>({
    queryKey: ["system", "workspaces", "me"],
    queryFn: async () => {
      const res = await api.get("/api/v1/system/workspaces/me");
      return res.data;
    },
    staleTime: 60_000,
    retry: false,
  });

  if (!data) return null;

  const links: Array<{ key: string; label: string; url: string; kind: "coach" | "gym" }> = [];
  if (data.coachWorkspace?.isActive && !data.coachWorkspace.isLocked) {
    links.push({
      key: "coach",
      label: isAr ? "لوحة تحكم الكابتن" : "Coach Dashboard",
      url: data.coachWorkspace.url,
      kind: "coach",
    });
  }
  if (data.gymOwnerWorkspace?.isActive && !data.gymOwnerWorkspace.isLocked) {
    links.push({
      key: "gym-owner",
      label: `${data.gymOwnerWorkspace.gymName} (${isAr ? "إدارة PT" : "PT System"})`,
      url: data.gymOwnerWorkspace.url,
      kind: "gym",
    });
  }
  for (const g of data.gymCoachWorkspaces ?? []) {
    links.push({
      key: `gym-coach-${g.gymId}`,
      label: `${g.gymName} (${isAr ? "حصصي" : "My PT"})`,
      url: g.url,
      kind: "gym",
    });
  }

  if (links.length === 0) return null;

  return (
    <>
      <div className={styles.userMenuDivider} />
      {links.map((item) => (
        <a
          key={item.key}
          href={item.url}
          onClick={onSelect}
          className={styles.userMenuItem}
          role="menuitem"
        >
          {item.kind === "coach" ? (
            <Dumbbell size={16} className="text-primary shrink-0" />
          ) : (
            <Building2 size={16} className="text-primary shrink-0" />
          )}
          <span className="flex-1 truncate">{item.label}</span>
          <ExternalLink size={13} className="opacity-60 shrink-0" />
        </a>
      ))}
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { Dumbbell, Flame, Globe, ListChecks, Target } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import enMessages from "@/messages/en.json";
import arMessages from "@/messages/ar.json";

export interface ExerciseDetail {
  slug: string;
  name: string;
  tip: string;
  sets: string;
  description: string;
  failureTip: string;
  image?: string;
}

const styles = {
  imageWrap: "relative w-full aspect-video rounded-2xl overflow-hidden bg-white/[0.03] border border-white/10 mb-5",
  image: "object-contain p-2",
  placeholder: "absolute inset-0 flex flex-col items-center justify-center gap-3 text-foreground/30 bg-gradient-to-br from-primary/10 via-transparent to-transparent",
  placeholderText: "text-[11px] font-black uppercase tracking-widest",
  targetBadge: "absolute top-3 ltr:right-3 rtl:left-3 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-primary bg-black/50 backdrop-blur border border-primary/30 rounded-full px-3 py-1.5 z-10",

  section: "mb-5",
  sectionHeader: "flex items-center justify-between gap-2 mb-2",
  label: "flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-foreground/40",
  langButton: "px-2.5 py-1 text-foreground/60 hover:text-primary bg-white/[0.03] hover:bg-white/5 rounded-xl transition-all border border-white/10 hover:border-primary/30 flex items-center gap-1.5 cursor-pointer",
  langText: "text-[11px] font-black uppercase",
  howTo: "text-foreground/80 text-sm leading-relaxed font-medium",

  failureBox: "rounded-2xl border border-primary/25 bg-primary/[0.07] p-4",
  failureLabel: "flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary mb-2",
  failureText: "text-foreground/80 text-sm leading-relaxed font-medium",
};

interface ExerciseModalProps {
  exercise: ExerciseDetail | null;
  onClose: () => void;
}

function findExerciseInLocale(
  exercisesData: typeof enMessages.Exercises,
  target: ExerciseDetail,
): ExerciseDetail | null {
  const muscles = Object.values(exercisesData.muscles) as Array<{
    exercises: ExerciseDetail[];
  }>;
  for (const muscle of muscles) {
    const exactMatch = muscle.exercises.find(
      (item) => item.slug === target.slug && (!target.image || item.image === target.image),
    );
    if (exactMatch) return exactMatch;
  }
  for (const muscle of muscles) {
    const slugMatch = muscle.exercises.find((item) => item.slug === target.slug);
    if (slugMatch) return slugMatch;
  }
  return null;
}

export function ExerciseModal({ exercise, onClose }: ExerciseModalProps) {
  const pageLocale = useLocale();
  const [failedSlug, setFailedSlug] = useState<string | null>(null);
  const [overrideState, setOverrideState] = useState<{
    key: string;
    lang: "en" | "ar";
  } | null>(null);

  const exerciseKey = exercise ? `${exercise.slug}:${exercise.image ?? ""}` : "";
  const defaultLang: "en" | "ar" = pageLocale === "ar" ? "ar" : "en";
  const modalLang: "en" | "ar" =
    overrideState && overrideState.key === exerciseKey ? overrideState.lang : defaultLang;

  const localizedBlock = modalLang === "ar" ? arMessages.Exercises : enMessages.Exercises;

  const activeExercise = useMemo(() => {
    if (!exercise) return null;
    if (modalLang === defaultLang) return exercise;
    return findExerciseInLocale(localizedBlock as typeof enMessages.Exercises, exercise) ?? exercise;
  }, [exercise, modalLang, defaultLang, localizedBlock]);

  if (!exercise || !activeExercise) return null;

  const showImage = !!exercise.image && failedSlug !== exercise.slug;
  const imageSrc =
    exercise.image && exercise.image.startsWith("/") && !exercise.image.startsWith("/platform/")
      ? `/platform${exercise.image}`
      : exercise.image;

  const toggleModalLanguage = () => {
    const nextLang = modalLang === "en" ? "ar" : "en";
    setOverrideState({ key: exerciseKey, lang: nextLang });
  };

  return (
    <Modal isOpen={!!exercise} onClose={onClose} title={activeExercise.name}>
      <div className={styles.imageWrap}>
        {showImage ? (
          <Image
            src={imageSrc!}
            alt={activeExercise.name}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, 480px"
            className={styles.image}
            onError={() => setFailedSlug(exercise.slug)}
          />
        ) : (
          <div className={styles.placeholder}>
            <Dumbbell size={36} />
            <span className={styles.placeholderText}>{localizedBlock.modal.imageSoon}</span>
          </div>
        )}
        <span className={styles.targetBadge}>
          <Target size={12} />
          {activeExercise.sets}
        </span>
      </div>

      <div dir={modalLang === "ar" ? "rtl" : "ltr"}>
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <p className={styles.label}>
              <ListChecks size={14} />
              {localizedBlock.modal.howTo}
            </p>
            <button
              type="button"
              onClick={toggleModalLanguage}
              className={styles.langButton}
              title={modalLang === "en" ? "التبديل إلى العربية" : "Switch to English"}
              aria-label={modalLang === "en" ? "Switch explanation to Arabic" : "Switch explanation to English"}
            >
              <Globe size={15} />
              <span className={styles.langText}>{modalLang === "en" ? "AR" : "EN"}</span>
            </button>
          </div>
          <p className={styles.howTo}>{activeExercise.description}</p>
        </div>

        <div className={styles.failureBox}>
          <p className={styles.failureLabel}>
            <Flame size={14} />
            {localizedBlock.modal.toFailure}
          </p>
          <p className={styles.failureText}>{activeExercise.failureTip}</p>
        </div>
      </div>
    </Modal>
  );
}

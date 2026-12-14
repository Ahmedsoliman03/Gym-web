'use client';

import { useRef, useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Award, X } from 'lucide-react';
import type { CertificationFilter } from '../types';

const styles = {
  container: "relative min-w-[190px]",
  trigger: (isOpen: boolean) => `
    w-full min-h-[52px] pl-4 pr-10 py-2.5 bg-[#0D121F] border-2
    transition-all duration-300 cursor-pointer flex items-center gap-2
    rounded-xl font-body ${isOpen ? 'border-primary/30 ring-4 ring-primary/10' : 'border-transparent'}
  `,
  selectedText: (isPlaceholder: boolean) => `
    text-sm font-bold ${isPlaceholder ? 'text-foreground/40' : 'text-foreground'}
  `,
  dropdown: `
    absolute z-50 w-full mt-2 bg-surface border border-white/5
    rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden
    backdrop-blur-xl
  `,
  scrollArea: "py-2",
  option: (isSelected: boolean) => `
    px-4 py-3.5 flex items-center justify-between cursor-pointer
    transition-all duration-200 hover:bg-primary/5 active:scale-[0.98]
    ${isSelected ? 'bg-primary/5' : ''}
  `,
  optionText: (isSelected: boolean) => `
    text-sm font-bold transition-colors ${isSelected ? 'text-primary' : 'text-foreground/70'}
  `,
  indicator: {
    active: "h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_12px_rgba(34,197,94,0.8)]",
    inactive: "h-2 w-2 rounded-full bg-white/5 border border-white/10"
  },
  clearButton: "absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-foreground/40 hover:text-foreground hover:bg-white/10 transition-all z-10"
};

const OPTIONS: CertificationFilter[] = ['all', 'certified', 'uncertified'];

export function CertificationDropdown({
  value,
  onChange,
}: {
  value: CertificationFilter;
  onChange: (val: CertificationFilter) => void;
}) {
  const t = useTranslations('Coaches');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const labelFor = (opt: CertificationFilter) => {
    if (opt === 'certified') return t('certifiedOnly');
    if (opt === 'uncertified') return t('uncertifiedOnly');
    return t('allCertifications');
  };

  return (
    <div ref={containerRef} className={styles.container}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((v) => !v);
          }
        }}
        className={styles.trigger(isOpen)}
      >
        <Award size={16} className={value === 'all' ? 'text-foreground/30 shrink-0' : 'text-primary shrink-0'} />
        <span className={styles.selectedText(value === 'all')}>
          {labelFor(value)}
        </span>
      </div>

      {value !== 'all' && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange('all');
          }}
          className={styles.clearButton}
          aria-label="Clear"
        >
          <X size={14} />
        </button>
      )}

      {isOpen && (
        <div className={styles.dropdown}>
          <div className={styles.scrollArea}>
            {OPTIONS.map((opt) => {
              const selected = value === opt;
              return (
                <div
                  key={opt}
                  onClick={() => {
                    onChange(opt);
                    setIsOpen(false);
                  }}
                  className={styles.option(selected)}
                >
                  <span className={styles.optionText(selected)}>{labelFor(opt)}</span>
                  <span className={selected ? styles.indicator.active : styles.indicator.inactive} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { useTranslations } from 'next-intl';
import { Mail20Regular, Chat20Regular } from '@fluentui/react-icons';
import type { OtpChannel } from '../types';

interface ActivationChannelSelectorProps {
    value: OtpChannel;
    onChange: (channel: OtpChannel) => void;
}

export function ActivationChannelSelector({
    value,
    onChange,
}: ActivationChannelSelectorProps) {
    const t = useTranslations('Auth');

    const options: Array<{
        id: OtpChannel;
        label: string;
        icon: typeof Chat20Regular;
    }> = [
        { id: 'whatsapp', label: t('whatsappOption'), icon: Chat20Regular },
        { id: 'email', label: t('emailOption'), icon: Mail20Regular },
    ];

    return (
        <div className="space-y-2">
            <label className="block text-[11px] font-black uppercase tracking-wider text-foreground/60">
                {t('activationChannelLabel')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label={t('activationChannelLabel')}>
                {options.map((opt) => {
                    const isSelected = value === opt.id;
                    const Icon = opt.icon;
                    return (
                        <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => onChange(opt.id)}
                            className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                                isSelected
                                    ? 'bg-primary/10 border-primary text-primary shadow-sm shadow-primary/15'
                                    : 'bg-white/[0.03] border-white/10 text-foreground/70 hover:border-white/25 hover:text-foreground'
                            }`}
                        >
                            <span className="flex items-center gap-2.5">
                                <Icon className="w-5 h-5 shrink-0" />
                                <span>{opt.label}</span>
                            </span>
                            <span
                                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                    isSelected ? 'border-primary' : 'border-white/30'
                                }`}
                            >
                                {isSelected && (
                                    <span className="w-2 h-2 rounded-full bg-primary" />
                                )}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

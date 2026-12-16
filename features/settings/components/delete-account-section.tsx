'use client';

import { useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { useRouter } from '@/i18n/routing';
import { toastApiError } from '@/utils/toast-api-error';
import { useDeleteAccountMutation } from '../services/settings.service';

export function DeleteAccountSection() {
    const t = useTranslations('Settings');
    const router = useRouter();
    const [confirming, setConfirming] = useState(false);
    const deleteAccount = useDeleteAccountMutation();

    const handleConfirmDelete = () => {
        deleteAccount.mutate(undefined, {
            onSuccess: () => {
                toast.success(t('deleteAccountSuccess'));
                router.push('/');
                router.refresh();
            },
            onError: (err) => {
                toastApiError(err, t('deleteAccountError'));
            },
        });
    };

    return (
        <div className="mt-4 space-y-4">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-200/90 leading-relaxed">
                <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
                <p>{t('deleteAccountWarning')}</p>
            </div>

            {!confirming ? (
                <button
                    type="button"
                    onClick={() => setConfirming(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 font-bold text-sm transition-colors cursor-pointer"
                >
                    <Trash2 size={16} />
                    <span>{t('deleteAccountButton')}</span>
                </button>
            ) : (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-red-500/30 space-y-3">
                    <div>
                        <p className="font-bold text-sm text-foreground">
                            {t('deleteAccountConfirmTitle')}
                        </p>
                        <p className="text-xs text-foreground/60 mt-1">
                            {t('deleteAccountConfirmDesc')}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            disabled={deleteAccount.isPending}
                            onClick={handleConfirmDelete}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {deleteAccount.isPending
                                ? t('deleteAccountDeleting')
                                : t('deleteAccountConfirmButton')}
                        </button>
                        <button
                            type="button"
                            disabled={deleteAccount.isPending}
                            onClick={() => setConfirming(false)}
                            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-foreground/70 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {t('deleteAccountCancel')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

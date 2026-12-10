'use client';

import { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Formik, Form, ErrorMessage } from 'formik';
import { useTranslations } from 'next-intl';
import { getOtpSchema } from '../validations';
import { SpinnerIos20Regular, ArrowRight24Regular } from '@fluentui/react-icons';
import { useAuthUser } from '../hooks/useAuthUser';
import { useResendCooldown } from '../hooks/useResendCooldown';
import {
    OTP_TIMER_SECONDS,
    OTP_TIMER_KEY,
    OTP_CHANNEL_KEY,
    OTP_SWITCH_COOLDOWN_KEY,
    OTP_EMAIL_KEY,
    OTP_PHONE_KEY,
    DEFAULT_OTP_CHANNEL,
} from '../types';
import type { OtpChannel } from '../types';
import { useRouter, Link } from '@/i18n/routing';
import { ArrowLeft, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import { toastApiError } from '@/utils/toast-api-error';
import { formatCountdown } from '@/utils/format';
import { LiveValidate } from '@/components/shared/live-validate';

const styles = {
    container: "space-y-8",
    backButton: "inline-flex items-center gap-2 text-foreground/40 hover:text-primary transition-colors mb-6 group cursor-pointer",
    backIcon: "w-4 h-4 transition-transform group-hover:-translate-x-1",
    backText: "text-xs font-black uppercase tracking-wider",
    header: "space-y-2 text-center",
    title: "text-4xl font-black text-white",
    subtitle: "text-foreground/50 text-[13px] leading-relaxed max-w-[280px] mx-auto",
    channelHint: "text-center text-[12px] font-semibold text-primary/90 bg-primary/5 border border-primary/15 rounded-xl py-2.5 px-4",
    form: "space-y-8",
    otpWrapper: "flex justify-between gap-2",
    otpInput: "w-12 h-16 bg-[#111827] border border-white/5 rounded-xl text-center text-2xl font-bold text-white focus:ring-2 focus:ring-primary/20 transition-all outline-none",
    error: "text-red-500 text-[10px] text-center mt-2",
    timerWrapper: "text-center space-y-2",
    timerText: "text-xs font-bold text-foreground/40",
    expiredText: "text-xs font-bold text-red-500",
    resendButton: "block mx-auto text-foreground/40 hover:text-primary text-[11px] font-bold uppercase tracking-wider transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:text-foreground/40 cursor-pointer",
    actions: "space-y-3",
    submitButton: "w-full py-4 bg-primary text-black rounded-xl font-semibold shadow-[0_8px_30px_rgb(34,197,94,0.3)] enabled:hover:scale-[1.01] enabled:active:scale-[0.99] transition-transform disabled:opacity-50 flex items-center justify-center gap-2 group cursor-pointer text-lg",
    submitIcon: "w-5 h-5 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform rtl:rotate-180 inline-block",
    switchButton: "w-full py-4 bg-primary/10 text-primary border border-primary/40 rounded-xl font-semibold enabled:hover:bg-primary/20 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer text-base"
};

const OTP_TIMER_MS = OTP_TIMER_SECONDS * 1000;

export default function OtpForm() {
    const t = useTranslations();
    const router = useRouter();
    const searchParams = useSearchParams();

    // The "Confirm Code Automatically" button in the OTP email links here
    // with ?email=&code= so the recipient doesn't have to copy/paste it —
    // email clients strip JavaScript, so a real clipboard-copy button in the
    // email itself isn't possible. These are read once at mount, before
    // Formik/otp state initialize, so they land as the actual starting values.
    const urlEmail = searchParams.get('email') || '';
    const urlCode = (searchParams.get('code') || '').replace(/\D/g, '').slice(0, 6);

    const { verifyOTP, resendOtp, updateOtpContact } = useAuthUser();
    const validationSchema = getOtpSchema(t);
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Email is normally stashed in localStorage by the register step; a code
    // sent via email can also arrive pre-filled through the URL (see above).
    const [email, setEmail] = useState(urlEmail);
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState(() => Array.from({ length: 6 }, (_, i) => urlCode[i] ?? ''));
    const [timeLeft, setTimeLeft] = useState(OTP_TIMER_SECONDS);
    const [isExpired, setIsExpired] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [isSwitching, setIsSwitching] = useState(false);
    const [isEditingContact, setIsEditingContact] = useState(false);
    const [editValue, setEditValue] = useState('');
    const [isSavingContact, setIsSavingContact] = useState(false);
    const [otpType, setOtpType] = useState<OtpChannel>(DEFAULT_OTP_CHANNEL);

    // Persisted 15s channel-switch cooldown; survives reloads/locale switches.
    const { secondsLeft: switchCooldown, start: startSwitchCooldown } = useResendCooldown({
        storageKey: OTP_SWITCH_COOLDOWN_KEY,
    });


    useEffect(() => {

        if (urlEmail) {
            setEmail(urlEmail);
            localStorage.setItem(OTP_EMAIL_KEY, urlEmail);
            localStorage.setItem(OTP_CHANNEL_KEY, 'email');
            setOtpType('email');
        } else {
            const storedEmail = localStorage.getItem(OTP_EMAIL_KEY);
            if (storedEmail) {
                setEmail(storedEmail);
            } else {
                router.replace('/register');
                return;
            }

            const storedPhone = localStorage.getItem(OTP_PHONE_KEY);
            if (storedPhone) {
                setPhone(storedPhone);
            }

            const storedType = localStorage.getItem(OTP_CHANNEL_KEY);
            if (storedType === 'whatsapp' || storedType === 'email') {
                setOtpType(storedType);
            }
        }


        const timerUntil = Number(localStorage.getItem(OTP_TIMER_KEY)) || 0;
        if (timerUntil) {
            const remaining = Math.ceil((timerUntil - Date.now()) / 1000);
            if (remaining > 0) {
                setTimeLeft(remaining);
            } else {
                setTimeLeft(0);
                setIsExpired(true);
            }
        } else {
            localStorage.setItem(OTP_TIMER_KEY, String(Date.now() + OTP_TIMER_MS));
        }
    }, []);

    useEffect(() => {
        if (timeLeft <= 0) {
            setIsExpired(true);
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft((prev) => prev - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft]);

    const handleVerify = async (code: string, type: OtpChannel): Promise<boolean> => {
        try {
            await verifyOTP({ email, otp: code, type });
           
            localStorage.removeItem(OTP_TIMER_KEY);
            localStorage.removeItem(OTP_EMAIL_KEY);
            localStorage.removeItem(OTP_PHONE_KEY);
            toast.success(t('Auth.registrationSuccess'));
            router.push('/login');
            return true;
        } catch (error) {
            toastApiError(error, t('Validation.error'));
            return false;
        }
    };


    const sendCode = async (type: OtpChannel): Promise<boolean> => {
        if (!email) {
            toast.error(t('Validation.error'));
            return false;
        }

        try {
            await resendOtp({ email, verification_method: type });
            toast.success(
                type === 'whatsapp'
                    ? t('Auth.otpSentWhatsapp')
                    : t('Auth.otpSentEmail'),
            );
            localStorage.setItem(OTP_TIMER_KEY, String(Date.now() + OTP_TIMER_MS));
            setTimeLeft(OTP_TIMER_SECONDS);
            setIsExpired(false);
            return true;
        } catch (error) {
            toastApiError(error, t('Validation.error'));
            return false;
        }
    };

    // Small button under the timer: resend through the same channel.
    const handleResend = async () => {
        setIsResending(true);
        try {
            await sendCode(otpType);
        } finally {
            setIsResending(false);
        }
    };


    const handleSwitchType = async () => {
        setIsSwitching(true);
        try {
            const next: OtpChannel = otpType === 'whatsapp' ? 'email' : 'whatsapp';
            const sent = await sendCode(next);
            if (!sent) return;

            setOtpType(next);
            localStorage.setItem(OTP_CHANNEL_KEY, next);
            setIsEditingContact(false);
            startSwitchCooldown();
        } finally {
            setIsSwitching(false);
        }
    };

    const handleStartEditContact = () => {
        setEditValue(otpType === 'whatsapp' ? phone : email);
        setIsEditingContact(true);
    };

    const handleSaveContact = async () => {
        const trimmed = editValue.trim();
        if (!trimmed || !email) {
            toast.error(t('Validation.error'));
            return;
        }
        setIsSavingContact(true);
        try {
            const payload =
                otpType === 'whatsapp'
                    ? { currentEmail: email, newPhone: trimmed, verification_method: otpType }
                    : { currentEmail: email, newEmail: trimmed, verification_method: otpType };
            const res = await updateOtpContact(payload);
            setEmail(res.email);
            setPhone(res.phone);
            localStorage.setItem(OTP_EMAIL_KEY, res.email);
            localStorage.setItem(OTP_PHONE_KEY, res.phone);
            localStorage.setItem(OTP_TIMER_KEY, String(Date.now() + OTP_TIMER_MS));
            setTimeLeft(OTP_TIMER_SECONDS);
            setIsExpired(false);
            setIsEditingContact(false);
            toast.success(
                otpType === 'whatsapp'
                    ? t('Auth.otpSentWhatsapp')
                    : t('Auth.otpSentEmail'),
            );
        } catch (error) {
            toastApiError(error, t('Validation.error'));
        } finally {
            setIsSavingContact(false);
        }
    };

    const handleChange = (
        index: number,
        value: string,
        setFieldValue: (field: string, value: string) => void,
    ) => {
        if (value.length > 1) value = value[value.length - 1];
        if (!/^\d*$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        setFieldValue('code', newOtp.join(''));

        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handlePaste = (
        e: React.ClipboardEvent<HTMLInputElement>,
        setFieldValue: (field: string, value: string) => void,
    ) => {
        e.preventDefault();
        const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, otp.length);
        if (!digits) return;

        const newOtp = Array.from({ length: otp.length }, (_, i) => digits[i] ?? '');
        setOtp(newOtp);
        setFieldValue('code', newOtp.join(''));

        // Focus the box after the last filled digit (or the final box).
        const nextIndex = Math.min(digits.length, otp.length - 1);
        inputRefs.current[nextIndex]?.focus();
    };

    return (
        <div className={styles.container}>
            <Link href="/register" className={styles.backButton}>
                <ArrowLeft className={styles.backIcon} />
                <span className={styles.backText}>{t('Auth.backToLogin')}</span>
            </Link>

            <div className={styles.header}>
                <h1 className={styles.title}>{t('Auth.verifyIdentity')}</h1>
                <p className={styles.subtitle}>
                    {t('Auth.otpSubtitle')}
                </p>
            </div>

            <Formik
                initialValues={{ code: urlCode }}
                validationSchema={validationSchema}
                onSubmit={async (values) => {
                    await handleVerify(values.code, otpType);
                }}
            >
                {({ isSubmitting, setFieldValue }) => (
                    <Form className={styles.form}>
                        <LiveValidate />

                        {/* Statement of where the code is (being) sent — flips
                            when the delivery channel is changed, with inline edit. */}
                        <div className={styles.channelHint}>
                            <p>
                                {otpType === 'whatsapp'
                                    ? t('Auth.channelHintWhatsapp')
                                    : t('Auth.channelHintEmail')}
                            </p>
                            {isEditingContact ? (
                                <div className="mt-2.5 space-y-2">
                                    <input
                                        type={otpType === 'whatsapp' ? 'tel' : 'email'}
                                        dir="ltr"
                                        value={editValue}
                                        onChange={(e) => setEditValue(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                void handleSaveContact();
                                            }
                                        }}
                                        placeholder={otpType === 'whatsapp' ? '+2010...' : 'name@example.com'}
                                        className="w-full bg-[#111827] border border-white/15 rounded-lg px-3 py-2 text-sm text-white text-center outline-none focus:ring-2 focus:ring-primary/30"
                                        disabled={isSavingContact}
                                    />
                                    <div className="flex items-center justify-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleSaveContact}
                                            disabled={isSavingContact}
                                            className="px-3 py-1.5 rounded-lg bg-primary text-black text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer flex items-center gap-1"
                                        >
                                            {isSavingContact ? (
                                                <SpinnerIos20Regular className="animate-spin" />
                                            ) : (
                                                t('Auth.saveAndResend')
                                            )}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsEditingContact(false)}
                                            disabled={isSavingContact}
                                            className="px-3 py-1.5 rounded-lg bg-white/5 text-foreground/70 text-xs font-bold hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                                        >
                                            {t('Auth.cancelEdit')}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-1.5 flex items-center justify-center gap-2 flex-wrap">
                                    <span dir="ltr" className="font-bold text-white">
                                        {otpType === 'whatsapp' ? phone : email}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleStartEditContact}
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                                    >
                                        <Pencil className="w-3 h-3" />
                                        <span>{otpType === 'whatsapp' ? t('Auth.editPhone') : t('Auth.editEmail')}</span>
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className={styles.otpWrapper}>
                            {otp.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={el => { inputRefs.current[index] = el; }}
                                    type="text"
                                    inputMode="numeric"
                                    value={digit}
                                    onChange={(e) => handleChange(index, e.target.value, setFieldValue)}
                                    onKeyDown={(e) => handleKeyDown(index, e)}
                                    onPaste={(e) => handlePaste(e, setFieldValue)}
                                    className={styles.otpInput}
                                    disabled={isExpired}
                                />
                            ))}
                        </div>
                        <ErrorMessage name="code" component="div" className={styles.error} />

                        {/* 5-minute code timer + resend (same channel) below it. */}
                        <div className={styles.timerWrapper}>
                            {isExpired ? (
                                <p className={styles.expiredText}>
                                    {t('Auth.otpExpired')}
                                </p>
                            ) : (
                                <p className={styles.timerText}>
                                    {t('Auth.timeRemaining', { time: formatCountdown(timeLeft) })}
                                </p>
                            )}
                                <button
                                    type="button"
                                    onClick={handleResend}
                                    disabled={isResending || timeLeft > 0}
                                    className={styles.resendButton}
                                >
                                    {isResending ? (
                                        <SpinnerIos20Regular className="animate-spin" />
                                    ) : otpType === 'whatsapp' ? (
                                        t('Auth.resendViaWhatsapp')
                                    ) : (
                                        t('Auth.resendViaEmail')
                                    )}
                                </button>
                            
                        </div>

                        <div className={styles.actions}>
                            <button
                                type="submit"
                                disabled={isSubmitting || isExpired}
                                className={styles.submitButton}
                            >
                                {isSubmitting ? (
                                    <SpinnerIos20Regular className="animate-spin" />
                                ) : (
                                    <>
                                        <span>{t('Auth.verifyAndComplete')}</span>
                                        <ArrowRight24Regular className={styles.submitIcon} />
                                    </>
                                )}
                            </button>

                     
                            <button
                                type="button"
                                onClick={handleSwitchType}
                                disabled={isSwitching || switchCooldown > 0}
                                className={styles.switchButton}
                            >
                                {isSwitching ? (
                                    <SpinnerIos20Regular className="animate-spin" />
                                ) : switchCooldown > 0 ? (
                                    t('Auth.timeRemaining', { time: formatCountdown(switchCooldown) })
                                ) : otpType === 'whatsapp' ? (
                                    t('Auth.sendAsEmail')
                                ) : (
                                    t('Auth.sendViaWhatsapp')
                                )}
                            </button>
                        </div>
                    </Form>
                )}
            </Formik>
        </div>
    );
}
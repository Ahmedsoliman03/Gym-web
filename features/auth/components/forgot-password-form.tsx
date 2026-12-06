'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ErrorMessage, Field, Form, Formik } from 'formik';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import {
    ArrowRight24Regular,
    Eye24Regular,
    EyeOff24Regular,
    Key24Regular,
    LockClosed24Regular,
    Mail24Regular,
    SpinnerIos20Regular,
} from '@fluentui/react-icons';
import { Link, useRouter } from '@/i18n/routing';
import { LiveValidate } from '@/components/shared/live-validate';
import { formatCountdown } from '@/utils/format';
import { toastApiError } from '@/utils/toast-api-error';
import { useAuthUser } from '../hooks/useAuthUser';
import { useResendCooldown } from '../hooks/useResendCooldown';
import {
    FORGOT_PASSWORD_CHANNEL_KEY,
    FORGOT_PASSWORD_EMAIL_KEY,
    FORGOT_PASSWORD_RESEND_COOLDOWN_KEY,
    FORGOT_PASSWORD_TIMER_KEY,
    OTP_TIMER_SECONDS,
    type OtpChannel,
} from '../types';
import { getForgotPasswordSchema, getResetPasswordSchema } from '../validations';

const OTP_TIMER_MS = OTP_TIMER_SECONDS * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

const styles = {
    container: 'space-y-6',
    backButton:
        'inline-flex items-center gap-2 text-foreground/40 hover:text-primary transition-colors mb-2 group cursor-pointer',
    backIcon:
        'w-4 h-4 transition-transform group-hover:-translate-x-1 rtl:rotate-180 rtl:group-hover:translate-x-1',
    backText: 'text-xs font-black uppercase tracking-wider',
    header: 'space-y-2 text-center',
    title: 'text-3xl font-black text-white',
    subtitle: 'text-foreground/60 text-[13px] leading-relaxed max-w-[340px] mx-auto',
    form: 'space-y-4',
    fieldWrapper: 'space-y-1.5',
    label: 'block text-xs font-semibold uppercase text-foreground/60 px-1',
    hint: 'text-xs text-foreground/45 px-1',
    inputWrapper: 'relative',
    inputIcon:
        'absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-foreground/30',
    input:
        'w-full ps-10 pe-4 py-3 min-h-12 bg-foreground/5 border border-white/5 rounded-2xl focus:ring-2 focus:ring-primary/20 focus-visible:outline-2 focus-visible:outline-primary transition-all outline-none text-base',
    otpInput:
        'w-full ps-10 pe-4 py-3 min-h-12 bg-foreground/5 border border-white/5 rounded-2xl focus:ring-2 focus:ring-primary/20 focus-visible:outline-2 focus-visible:outline-primary transition-all outline-none text-base font-mono tracking-[0.4em]',
    inputPassword:
        'w-full ps-10 pe-12 py-3 min-h-12 bg-foreground/5 border border-white/5 rounded-2xl focus:ring-2 focus:ring-primary/20 focus-visible:outline-2 focus-visible:outline-primary transition-all outline-none text-base',
    eyeButton:
        'absolute inset-y-0 end-0 pe-3.5 flex items-center text-foreground/40 hover:text-foreground/70 transition-colors cursor-pointer',
    error: 'text-red-500 text-xs mt-1 px-1',
    channelGroup: 'space-y-2',
    channelGrid: 'grid grid-cols-2 gap-2.5',
    channelOption: (active: boolean) =>
        `flex items-center justify-center gap-2 min-h-12 px-3 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${
            active
                ? 'bg-primary/15 border-primary text-primary'
                : 'bg-foreground/5 border-white/5 text-foreground/60 hover:text-foreground'
        }`,
    submitButton:
        'w-full py-4 min-h-12 bg-primary text-black rounded-xl font-semibold shadow-lg shadow-primary/20 enabled:hover:scale-[1.01] enabled:active:scale-[0.99] transition-transform disabled:opacity-50 flex items-center justify-center gap-2 group cursor-pointer text-base uppercase',
    submitIcon:
        'w-5 h-5 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform rtl:rotate-180 inline-block',
    metaCard:
        'flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/5 px-4 py-3 text-xs',
    metaEmail: 'font-semibold text-white truncate',
    changeEmailBtn:
        'shrink-0 text-primary font-bold hover:underline cursor-pointer',
    resendRow: 'flex flex-col items-center gap-2 pt-1 text-center',
    timerText: 'text-xs font-semibold text-foreground/45',
    expiredText: 'text-xs font-semibold text-red-400',
    resendActions: 'flex flex-wrap items-center justify-center gap-3',
    resendBtn:
        'text-xs font-bold uppercase tracking-wider text-foreground/60 hover:text-primary transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer',
};

function clearForgotPasswordStorage() {
    localStorage.removeItem(FORGOT_PASSWORD_EMAIL_KEY);
    localStorage.removeItem(FORGOT_PASSWORD_TIMER_KEY);
    localStorage.removeItem(FORGOT_PASSWORD_CHANNEL_KEY);
    localStorage.removeItem(FORGOT_PASSWORD_RESEND_COOLDOWN_KEY);
}

export default function ForgotPasswordForm() {
    const t = useTranslations();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { forgotPassword, resetPassword } = useAuthUser();

    const urlEmail = (searchParams.get('email') || '').trim();
    const urlCode = (searchParams.get('code') || '').replace(/\D/g, '').slice(0, 6);

    const [step, setStep] = useState<'request' | 'reset'>(() => (urlEmail ? 'reset' : 'request'));
    const [email, setEmail] = useState(() => {
        if (urlEmail) return urlEmail;
        if (typeof window === 'undefined') return '';
        return (
            localStorage.getItem(FORGOT_PASSWORD_EMAIL_KEY) ??
            localStorage.getItem('rememberedEmail') ??
            ''
        );
    });
    const [channel, setChannel] = useState<OtpChannel>('email');
    const [timeLeft, setTimeLeft] = useState(OTP_TIMER_SECONDS);
    const [isResending, setIsResending] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const {
        secondsLeft: resendCooldown,
        isCoolingDown,
        start: startResendCooldown,
    } = useResendCooldown({
        storageKey: FORGOT_PASSWORD_RESEND_COOLDOWN_KEY,
        durationMs: RESEND_COOLDOWN_MS,
    });

    useEffect(() => {
        if (urlEmail) {
            setEmail(urlEmail);
            setChannel('email');
            setStep('reset');
            localStorage.setItem(FORGOT_PASSWORD_EMAIL_KEY, urlEmail);
            localStorage.setItem(FORGOT_PASSWORD_CHANNEL_KEY, 'email');
            if (!localStorage.getItem(FORGOT_PASSWORD_TIMER_KEY)) {
                localStorage.setItem(
                    FORGOT_PASSWORD_TIMER_KEY,
                    String(Date.now() + OTP_TIMER_MS),
                );
            }
        } else {
            const storedEmail = localStorage.getItem(FORGOT_PASSWORD_EMAIL_KEY);
            const timerUntil = Number(localStorage.getItem(FORGOT_PASSWORD_TIMER_KEY)) || 0;
            const storedChannel = localStorage.getItem(FORGOT_PASSWORD_CHANNEL_KEY);
            if (storedChannel === 'email' || storedChannel === 'whatsapp') {
                setChannel(storedChannel);
            }
            if (storedEmail && timerUntil > Date.now()) {
                setEmail(storedEmail);
                setStep('reset');
            }
        }

        const timerUntil = Number(localStorage.getItem(FORGOT_PASSWORD_TIMER_KEY)) || 0;
        if (timerUntil) {
            const remaining = Math.max(0, Math.ceil((timerUntil - Date.now()) / 1000));
            setTimeLeft(remaining);
        }
    }, [urlEmail]);

    useEffect(() => {
        if (step !== 'reset' || timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft((prev) => Math.max(0, prev - 1));
        }, 1000);

        return () => clearInterval(timer);
    }, [step, timeLeft]);

    const sendResetCode = async (targetEmail: string, method: OtpChannel): Promise<boolean> => {
        try {
            await forgotPassword({
                email: targetEmail.trim(),
                verification_method: method,
            });
            localStorage.setItem(FORGOT_PASSWORD_EMAIL_KEY, targetEmail.trim());
            localStorage.setItem(FORGOT_PASSWORD_CHANNEL_KEY, method);
            localStorage.setItem(
                FORGOT_PASSWORD_TIMER_KEY,
                String(Date.now() + OTP_TIMER_MS),
            );
            setEmail(targetEmail.trim());
            setChannel(method);
            setTimeLeft(OTP_TIMER_SECONDS);
            startResendCooldown();
            toast.success(
                method === 'whatsapp'
                    ? t('Auth.resetCodeSentWhatsapp')
                    : t('Auth.resetCodeSentEmail'),
            );
            return true;
        } catch (error) {
            toastApiError(error, t('Validation.error'));
            return false;
        }
    };

    const handleResend = async (method: OtpChannel) => {
        if (!email || isCoolingDown || isResending) return;
        setIsResending(true);
        try {
            await sendResetCode(email, method);
        } finally {
            setIsResending(false);
        }
    };

    const handleChangeEmail = () => {
        clearForgotPasswordStorage();
        setStep('request');
        setTimeLeft(OTP_TIMER_SECONDS);
    };

    if (step === 'request') {
        return (
            <div className={styles.container}>
                <Link href="/login" className={styles.backButton}>
                    <ArrowLeft className={styles.backIcon} />
                    <span className={styles.backText}>{t('Auth.returnToLogin')}</span>
                </Link>

                <div className={styles.header}>
                    <h1 className={styles.title}>{t('Auth.forgotPasswordTitle')}</h1>
                    <p className={styles.subtitle}>{t('Auth.forgotPasswordSubtitle')}</p>
                </div>

                <Formik
                    initialValues={{ email }}
                    enableReinitialize
                    validationSchema={getForgotPasswordSchema(t)}
                    onSubmit={async (values) => {
                        const sent = await sendResetCode(values.email, channel);
                        if (sent) {
                            setStep('reset');
                        }
                    }}
                >
                    {({ isSubmitting }) => (
                        <Form className={styles.form} noValidate>
                            <LiveValidate />

                            <div className={styles.fieldWrapper}>
                                <label htmlFor="forgot-email" className={styles.label}>
                                    {t('Auth.emailAddress')}
                                </label>
                                <div className={styles.inputWrapper}>
                                    <div className={styles.inputIcon}>
                                        <Mail24Regular />
                                    </div>
                                    <Field
                                        id="forgot-email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        autoCorrect="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        enterKeyHint="done"
                                        className={styles.input}
                                        placeholder={t('Auth.emailPlaceholder')}
                                        required
                                    />
                                </div>
                                <ErrorMessage
                                    name="email"
                                    component="div"
                                    className={styles.error}
                                />
                            </div>

                            <fieldset className={styles.channelGroup}>
                                <legend className={styles.label}>
                                    {t('Auth.resetDeliveryMethod')}
                                </legend>
                                <div className={styles.channelGrid}>
                                    <label className={styles.channelOption(channel === 'email')}>
                                        <input
                                            type="radio"
                                            name="verification_method"
                                            value="email"
                                            checked={channel === 'email'}
                                            onChange={() => setChannel('email')}
                                            className="sr-only"
                                        />
                                        <span>{t('Auth.viaEmail')}</span>
                                    </label>
                                    <label className={styles.channelOption(channel === 'whatsapp')}>
                                        <input
                                            type="radio"
                                            name="verification_method"
                                            value="whatsapp"
                                            checked={channel === 'whatsapp'}
                                            onChange={() => setChannel('whatsapp')}
                                            className="sr-only"
                                        />
                                        <span>{t('Auth.viaWhatsapp')}</span>
                                    </label>
                                </div>
                            </fieldset>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className={styles.submitButton}
                            >
                                {isSubmitting ? (
                                    <SpinnerIos20Regular className="animate-spin" />
                                ) : (
                                    <>
                                        <span>{t('Auth.sendResetCode')}</span>
                                        <ArrowRight24Regular className={styles.submitIcon} />
                                    </>
                                )}
                            </button>
                        </Form>
                    )}
                </Formik>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <Link href="/login" className={styles.backButton}>
                <ArrowLeft className={styles.backIcon} />
                <span className={styles.backText}>{t('Auth.returnToLogin')}</span>
            </Link>

            <div className={styles.header}>
                <h1 className={styles.title}>{t('Auth.resetPasswordTitle')}</h1>
                <p className={styles.subtitle}>{t('Auth.resetPasswordSubtitle')}</p>
            </div>

            <div className={styles.metaCard}>
                <span className={styles.metaEmail} dir="ltr">
                    {email}
                </span>
                <button
                    type="button"
                    onClick={handleChangeEmail}
                    className={styles.changeEmailBtn}
                >
                    {t('Auth.changeEmail')}
                </button>
            </div>

            <Formik
                initialValues={{
                    otp: urlCode,
                    password: '',
                    confirmPassword: '',
                }}
                validationSchema={getResetPasswordSchema(t)}
                onSubmit={async (values) => {
                    try {
                        await resetPassword({
                            email,
                            otp: values.otp,
                            password: values.password,
                            confirmPassword: values.confirmPassword,
                        });
                        clearForgotPasswordStorage();
                        toast.success(t('Auth.passwordResetSuccess'));
                        router.push('/');
                    } catch (error) {
                        toastApiError(error, t('Validation.error'));
                    }
                }}
            >
                {({ isSubmitting, values, setFieldValue }) => (
                    <Form className={styles.form} noValidate>
                        <LiveValidate />

                        <div className={styles.fieldWrapper}>
                            <label htmlFor="reset-otp" className={styles.label}>
                                {t('Auth.verificationCode')}
                            </label>
                            <p id="reset-otp-hint" className={styles.hint}>
                                {t('Auth.resetCodeHint')}
                            </p>
                            <div className={styles.inputWrapper}>
                                <div className={styles.inputIcon}>
                                    <Key24Regular />
                                </div>
                                <input
                                    id="reset-otp"
                                    name="otp"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    autoCorrect="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    pattern="\d{6}"
                                    maxLength={6}
                                    enterKeyHint="next"
                                    aria-describedby="reset-otp-hint"
                                    dir="ltr"
                                    value={values.otp}
                                    onChange={(e) => {
                                        const digits = e.target.value
                                            .replace(/\D/g, '')
                                            .slice(0, 6);
                                        void setFieldValue('otp', digits);
                                    }}
                                    className={styles.otpInput}
                                    placeholder="000000"
                                    required
                                />
                            </div>
                            <ErrorMessage
                                name="otp"
                                component="div"
                                className={styles.error}
                            />
                        </div>

                        <div className={styles.fieldWrapper}>
                            <label htmlFor="reset-password" className={styles.label}>
                                {t('Auth.newPassword')}
                            </label>
                            <p id="reset-password-hint" className={styles.hint}>
                                {t('Auth.passwordHint')}
                            </p>
                            <div className={styles.inputWrapper}>
                                <div className={styles.inputIcon}>
                                    <LockClosed24Regular />
                                </div>
                                <Field
                                    id="reset-password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    enterKeyHint="next"
                                    aria-describedby="reset-password-hint"
                                    className={styles.inputPassword}
                                    placeholder={t('Auth.passwordPlaceholder')}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className={styles.eyeButton}
                                    aria-pressed={showPassword}
                                    aria-label={
                                        showPassword
                                            ? t('Auth.hidePassword')
                                            : t('Auth.showPassword')
                                    }
                                >
                                    {showPassword ? <EyeOff24Regular /> : <Eye24Regular />}
                                </button>
                            </div>
                            <ErrorMessage
                                name="password"
                                component="div"
                                className={styles.error}
                            />
                        </div>

                        <div className={styles.fieldWrapper}>
                            <label htmlFor="reset-confirm-password" className={styles.label}>
                                {t('Validation.confirmPassword')}
                            </label>
                            <div className={styles.inputWrapper}>
                                <div className={styles.inputIcon}>
                                    <LockClosed24Regular />
                                </div>
                                <Field
                                    id="reset-confirm-password"
                                    name="confirmPassword"
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    enterKeyHint="done"
                                    className={styles.inputPassword}
                                    placeholder={t('Auth.passwordPlaceholder')}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                                    className={styles.eyeButton}
                                    aria-pressed={showConfirmPassword}
                                    aria-label={
                                        showConfirmPassword
                                            ? t('Auth.hidePassword')
                                            : t('Auth.showPassword')
                                    }
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff24Regular />
                                    ) : (
                                        <Eye24Regular />
                                    )}
                                </button>
                            </div>
                            <ErrorMessage
                                name="confirmPassword"
                                component="div"
                                className={styles.error}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={styles.submitButton}
                        >
                            {isSubmitting ? (
                                <SpinnerIos20Regular className="animate-spin" />
                            ) : (
                                <>
                                    <span>{t('Auth.resetPasswordSubmit')}</span>
                                    <ArrowRight24Regular className={styles.submitIcon} />
                                </>
                            )}
                        </button>
                    </Form>
                )}
            </Formik>

            <div className={styles.resendRow}>
                {timeLeft > 0 ? (
                    <p className={styles.timerText}>
                        {t('Auth.timeRemaining', { time: formatCountdown(timeLeft) })}
                    </p>
                ) : (
                    <p className={styles.expiredText}>{t('Auth.otpExpired')}</p>
                )}

                <div className={styles.resendActions}>
                    <button
                        type="button"
                        disabled={isCoolingDown || isResending}
                        onClick={() => handleResend(channel)}
                        className={styles.resendBtn}
                    >
                        {isCoolingDown
                            ? t('Auth.resendCountdown', { seconds: resendCooldown })
                            : channel === 'whatsapp'
                                ? t('Auth.resendViaWhatsapp')
                                : t('Auth.resendViaEmail')}
                    </button>
                    {!isCoolingDown && (
                        <button
                            type="button"
                            disabled={isResending}
                            onClick={() =>
                                handleResend(channel === 'email' ? 'whatsapp' : 'email')
                            }
                            className={styles.resendBtn}
                        >
                            {channel === 'email'
                                ? t('Auth.sendViaWhatsapp')
                                : t('Auth.sendAsEmail')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

'use client';

import { Form, Field, ErrorMessage } from 'formik';
import { useTranslations } from 'next-intl';
import { useRef, useCallback, useState } from 'react';
import { 
    SpinnerIos20Regular, 
    ArrowRight24Regular, 
    ArrowUpload24Regular, 
    Image24Regular,
    DocumentPdf24Regular,
} from '@fluentui/react-icons';
import { LocationDetectButton } from '@/components/ui/location-detect-button';
import { useLocationDetect, LocationResult } from '@/hooks/use-location-detect';
import { useFileDrop } from '@/hooks/use-file-drop';
import { LiveValidate } from '@/components/shared/live-validate';
import { FormPersist } from '@/components/shared/form-persist';
import { WhyWeAsk } from '@/components/shared/why-we-ask';
import { GymFormInnerProps } from '../types';
import { ActivationChannelSelector } from './activation-channel-selector';
import { useR2Upload } from '@/hooks/use-r2-upload';
import toast from 'react-hot-toast';

const styles = {
    form: "space-y-6",
    gridWrapper: "grid grid-cols-1 md:grid-cols-2 gap-4",
    fieldWrapper: "space-y-2",
    label: "text-[11px] font-bold text-foreground/50 px-1 uppercase",
    input: "w-full px-4 py-3.5 bg-[#0D121F] border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all outline-none text-foreground text-sm font-medium",
    error: "text-red-500 text-[10px] mt-1 px-1",
    uploadContainer: "relative w-full py-6 px-4 bg-[#0D121F] border-2 border-dashed border-foreground/5 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary/20 hover:bg-primary/5 transition-all group min-h-[100px]",
    uploadContainerDragging: "border-primary/40 bg-primary/10",
    uploadIcon: "text-foreground/20 group-hover:text-primary transition-colors h-8 w-8",
    uploadText: "text-xs font-medium text-foreground/40 text-center",
    submitWrapper: "flex justify-center pt-2",
    submitButton: "w-full py-4 bg-primary text-black rounded-xl font-semibold shadow-lg shadow-primary/20 enabled:hover:scale-[1.01] enabled:active:scale-[0.99] transition-transform disabled:opacity-50 flex items-center justify-center gap-2 group cursor-pointer text-base uppercase",
    submitIcon: "group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform rtl:rotate-180 inline-block"
};

const DOCUMENT_ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,application/pdf,.pdf';

export function GymFormInner({ isSubmitting, values, setFieldValue }: GymFormInnerProps) {
    const t = useTranslations();
    const tLoc = useTranslations('Location');
    const gymLicenseRef = useRef<HTMLInputElement>(null);
    const gymPhotoRef = useRef<HTMLInputElement>(null);
    const { uploadFile, uploadProgress } = useR2Upload();
    const [licenseUploading, setLicenseUploading] = useState(false);
    const [licensePreview, setLicensePreview] = useState<{ url: string; isPdf: boolean; name: string } | null>(null);
    const [photoUploading, setPhotoUploading] = useState(false);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);

    const handleLicenseUpload = async (file: File) => {
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        setLicensePreview({ url: isPdf ? '' : URL.createObjectURL(file), isPdf, name: file.name });
        setLicenseUploading(true);
        try {
            const path = await uploadFile(file, 'license');
            setFieldValue('gymLicense', path);
        } catch {
            toast.error('Upload failed');
            setLicensePreview(null);
        } finally {
            setLicenseUploading(false);
        }
    };

    const licenseDrop = useFileDrop({
        accept: DOCUMENT_ACCEPT,
        onFiles: async (files) => {
            await handleLicenseUpload(files[0]);
        },
    });
    const photoDrop = useFileDrop({
        accept: 'image/*',
        onFiles: async (files) => {
            const file = files[0];
            setPhotoPreview(URL.createObjectURL(file));
            setPhotoUploading(true);
            try {
                const path = await uploadFile(file, 'gym_photo');
                setFieldValue('gymPhoto', path);
            } catch { 
                toast.error('Upload failed'); 
                setPhotoPreview(null);
            } finally { setPhotoUploading(false); }
        },
    });

    const handleLocationSuccess = useCallback((result: LocationResult) => {
        if (result.governorate) setFieldValue('governorate', result.governorate);
        if (result.city) setFieldValue('city', result.city);
        if (result.area) setFieldValue('area', result.area);
        const streetParts = [result.building, result.road].filter(Boolean);
        const detailedAddress =
            streetParts.length > 0
                ? streetParts.join(' ')
                : result.display_name ||
                  [result.area, result.city].filter(Boolean).join(', ');
        if (detailedAddress) setFieldValue('gymAddress', detailedAddress);
    }, [setFieldValue]);

    const { status: locStatus, error: locError, detect } = useLocationDetect(handleLocationSuccess);

    return (
        <Form className={styles.form}>
            <LiveValidate />
            <FormPersist storageKey="draft:gym-request" />
            <div className={styles.gridWrapper}>
                {/* Gym Name */}
                <div className={styles.fieldWrapper}>
                    <label className={styles.label}>{t('Auth.gymName')}</label>
                    <Field name="gymName" className={styles.input} placeholder={t('Auth.gymNamePlaceholder')} />
                    <ErrorMessage name="gymName" component="div" className={styles.error} />
                </div>

                {/* Contact Person */}
                <div className={styles.fieldWrapper}>
                    <label className={styles.label}>{t('Auth.contactPerson')}</label>
                    <Field name="contactPerson" className={styles.input} placeholder={t('Auth.contactPersonPlaceholder')} />
                    <ErrorMessage name="contactPerson" component="div" className={styles.error} />
                </div>

                {/* Member Count — digits only via inputMode + type=number. */}
                <div className={styles.fieldWrapper}>
                    <label className={styles.label}>{t('Auth.memberCount')}</label>
                    <Field
                        name="memberCount"
                        type="number"
                        min={0}
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className={styles.input}
                        placeholder={t('Auth.memberCountPlaceholder')}
                    />
                    <ErrorMessage name="memberCount" component="div" className={styles.error} />
                </div>

                {/* Phone */}
                <div className={styles.fieldWrapper}>
                    <label className={styles.label}>{t('Auth.phone')}</label>
                    <Field id="gym-phone" name="phone" autoComplete="section-gym tel" className={styles.input} placeholder={t('Auth.phonePlaceholder')} />
                    <ErrorMessage name="phone" component="div" className={styles.error} />
                </div>

                {/* Email */}
                <div className={`${styles.fieldWrapper} md:col-span-2`}>
                    <label className={styles.label}>{t('Auth.email')}</label>
                    <Field id="gym-email" name="email" type="email" autoComplete="section-gym email" className={styles.input} placeholder={t('Auth.emailPlaceholder')} />
                    <ErrorMessage name="email" component="div" className={styles.error} />
                </div>
            </div>

            {/* ── Location Section ── */}
            <div className="space-y-4 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <p className="text-[11px] font-bold text-foreground/40 uppercase tracking-wider">
                        {tLoc('address')}
                    </p>
                    <LocationDetectButton
                        status={locStatus}
                        error={locError}
                        onClick={detect}
                        className="w-auto flex-shrink-0"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Governorate */}
                    <div className={styles.fieldWrapper}>
                        <label className={styles.label}>{tLoc('governorate')}</label>
                        <input
                            type="text"
                            value={values.governorate ?? ''}
                            onChange={(e) => setFieldValue('governorate', e.target.value)}
                            className={styles.input}
                            placeholder={tLoc('governoratePlaceholder')}
                        />
                        <ErrorMessage name="governorate" component="div" className={styles.error} />
                    </div>

                    {/* City */}
                    <div className={styles.fieldWrapper}>
                        <label className={styles.label}>{tLoc('city')}</label>
                        <input
                            type="text"
                            value={values.city ?? ''}
                            onChange={(e) => setFieldValue('city', e.target.value)}
                            className={styles.input}
                            placeholder={tLoc('cityPlaceholder')}
                        />
                        <ErrorMessage name="city" component="div" className={styles.error} />
                    </div>

                    {/* Area */}
                    <div className={styles.fieldWrapper}>
                        <label className={styles.label}>{tLoc('area')}</label>
                        <input
                            type="text"
                            value={values.area ?? ''}
                            onChange={(e) => setFieldValue('area', e.target.value)}
                            className={styles.input}
                            placeholder={tLoc('areaPlaceholder')}
                        />
                        <ErrorMessage name="area" component="div" className={styles.error} />
                    </div>
                </div>

                {/* Detailed Address */}
                <div className={styles.fieldWrapper}>
                    <label className={styles.label}>{t('Auth.gymAddress')}</label>
                    <Field name="gymAddress" className={styles.input} placeholder={t('Auth.gymAddressPlaceholder')} />
                    <ErrorMessage name="gymAddress" component="div" className={styles.error} />
                </div>
            </div>

            <div className={styles.gridWrapper}>
                {/* Gym License */}
                <div className={styles.fieldWrapper}>
                    <label className={`${styles.label} inline-flex items-center gap-1.5`}>
                        {t('Auth.gymLicense')}
                        <WhyWeAsk
                            text={t('Auth.gymLicenseWhy')}
                            label={t('Auth.whyWeAsk')}
                        />
                    </label>
                    <div
                        onClick={() => gymLicenseRef.current?.click()}
                        {...licenseDrop.dropHandlers}
                        className={`${styles.uploadContainer} ${licenseDrop.isDragging ? styles.uploadContainerDragging : ''}`}
                    >
                        <input
                            ref={gymLicenseRef}
                            type="file"
                            name="gymLicense"
                            className="hidden"
                            accept={DOCUMENT_ACCEPT}
                            onChange={async (e) => {
                                const file = e.currentTarget.files?.[0];
                                if (!file) return;
                                e.currentTarget.value = '';
                                await handleLicenseUpload(file);
                            }}
                        />
                        {licensePreview ? (
                            <div className="relative w-full">
                                {licensePreview.isPdf ? (
                                    <div className="w-full h-40 rounded-lg bg-black/20 flex flex-col items-center justify-center gap-2 px-4">
                                        <DocumentPdf24Regular className="h-10 w-10 text-primary" />
                                        <span className="text-xs font-bold text-foreground/80 truncate max-w-full">
                                            {licensePreview.name}
                                        </span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded">
                                            PDF
                                        </span>
                                    </div>
                                ) : (
                                    <img 
                                        src={licensePreview.url} 
                                        alt="License Preview" 
                                        className="w-full h-40 object-contain rounded-lg bg-black/20"
                                    />
                                )}
                                {licenseUploading && (
                                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-bold text-sm rounded-lg z-10">
                                        {uploadProgress}%
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                <ArrowUpload24Regular className={styles.uploadIcon} />
                                <span className={styles.uploadText}>{t('Auth.gymLicense')}</span>
                            </>
                        )}
                    </div>
                    <ErrorMessage name="gymLicense" component="div" className={styles.error} />
                </div>

                {/* Gym Photo */}
                <div className={styles.fieldWrapper}>
                    <label className={styles.label}>{t('Auth.gymPhoto')}</label>
                    <div
                        onClick={() => gymPhotoRef.current?.click()}
                        {...photoDrop.dropHandlers}
                        className={`${styles.uploadContainer} ${photoDrop.isDragging ? styles.uploadContainerDragging : ''}`}
                    >
                        <input
                            ref={gymPhotoRef}
                            type="file"
                            name="gymPhoto"
                            className="hidden"
                            accept="image/*"
                            onChange={async (e) => {
                                const file = e.currentTarget.files?.[0];
                                if (!file) return;
                                e.currentTarget.value = '';
                                setPhotoPreview(URL.createObjectURL(file));
                                setPhotoUploading(true);
                                try {
                                    const path = await uploadFile(file, 'gym_photo');
                                    setFieldValue('gymPhoto', path);
                                } catch { 
                                    toast.error('Upload failed'); 
                                    setPhotoPreview(null);
                                } finally { setPhotoUploading(false); }
                            }}
                        />
                        {photoPreview ? (
                            <div className="relative w-full">
                                <img 
                                    src={photoPreview} 
                                    alt="Gym Preview" 
                                    className="w-full h-40 object-contain rounded-lg bg-black/20"
                                />
                                {photoUploading && (
                                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-bold text-sm rounded-lg z-10">
                                        {uploadProgress}%
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                <Image24Regular className={styles.uploadIcon} />
                                <span className={styles.uploadText}>{t('Auth.gymPhoto')}</span>
                            </>
                        )}
                    </div>
                    <ErrorMessage name="gymPhoto" component="div" className={styles.error} />
                </div>
            </div>

            <ActivationChannelSelector
                value={values.verification_method}
                onChange={(channel) => setFieldValue('verification_method', channel)}
            />

            <div className={styles.submitWrapper}>
                <button type="submit" disabled={isSubmitting || licenseUploading || photoUploading} className={styles.submitButton}>
                    {isSubmitting ? (
                        <SpinnerIos20Regular className="animate-spin" />
                    ) : (
                        <>
                            <span>{t('Auth.submitApplication')}</span>
                            <ArrowRight24Regular className={styles.submitIcon} />
                        </>
                    )}
                </button>
            </div>
        </Form>
    );
}

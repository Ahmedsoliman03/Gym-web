'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowUpRight, CheckCircle2, Mail, MessageCircle, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/utils/axios';
import {
  SUPPORT_EMAIL,
  SUPPORT_EMAIL_URL,
  SUPPORT_WHATSAPP_URL,
} from '@/components/shared/contact-support';

export default function ContactPage() {
  const t = useTranslations('Contact');
  const locale = useLocale();
  const isRtl = locale === 'ar';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('general');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || message.trim().length < 5) return;
    setSubmitting(true);
    try {
      await api.post('/api/core/contact/', {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        topic,
        message: message.trim(),
        language: locale,
      });
      setSubmitted(true);
      toast.success(t('successTitle'));
      setName('');
      setEmail('');
      setPhone('');
      setTopic('general');
      setMessage('');
    } catch {
      toast.error(t('errorToast'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen bg-[#0B0F1A] text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="inline-flex items-center rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-3.5 py-1 text-xs font-bold text-[#22C55E]">
            {t('badge')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            {t('title')}
          </h1>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-gray-400">
            {t('subtitle')}
          </p>
        </div>

        {/* Section 1: Direct Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* WhatsApp Card */}
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-2xl border border-white/10 bg-[#161B2B] p-6 flex flex-col justify-between gap-5 transition-all hover:border-[#22C55E]/50 hover:shadow-[0_12px_40px_rgba(34,197,94,0.12)]"
          >
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#22C55E]">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-white">{t('whatsappTitle')}</h2>
                <p className="mt-1 text-sm text-gray-400 leading-relaxed">
                  {t('whatsappDesc')}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <span dir="ltr" className="text-sm font-bold text-gray-200">
                01159133110
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#22C55E] group-hover:underline">
                <span>{t('whatsappAction')}</span>
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </a>

          {/* Email Card */}
          <a
            href={SUPPORT_EMAIL_URL}
            className="group rounded-2xl border border-white/10 bg-[#161B2B] p-6 flex flex-col justify-between gap-5 transition-all hover:border-[#22C55E]/50 hover:shadow-[0_12px_40px_rgba(34,197,94,0.12)]"
          >
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#22C55E]">
                <Mail className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-white">{t('emailTitle')}</h2>
                <p className="mt-1 text-sm text-gray-400 leading-relaxed">
                  {t('emailDesc')}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <span dir="ltr" className="text-sm font-bold text-gray-200">
                {SUPPORT_EMAIL}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#22C55E] group-hover:underline">
                <span>{t('emailAction')}</span>
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </a>
        </div>

        {/* Section 2: Support & Inquiry Form */}
        <div className="rounded-2xl border border-white/10 bg-[#161B2B] p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-white">{t('formTitle')}</h2>
            <p className="text-sm text-gray-400">{t('formSubtitle')}</p>
          </div>

          {submitted ? (
            <div className="rounded-2xl border border-[#22C55E]/30 bg-[#22C55E]/10 p-6 text-center space-y-3">
              <CheckCircle2 className="h-10 w-10 text-[#22C55E] mx-auto" />
              <h3 className="text-lg font-bold text-white">{t('successTitle')}</h3>
              <p className="text-sm text-gray-300 max-w-md mx-auto">{t('successDesc')}</p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="inline-flex items-center justify-center rounded-xl bg-[#22C55E] px-5 py-2.5 text-xs font-extrabold text-black hover:brightness-110"
              >
                {t('sendAnother')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="block text-xs font-bold text-gray-300">
                    {t('nameLabel')}
                  </label>
                  <input
                    id="contact-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('namePlaceholder')}
                    className="w-full h-11 rounded-xl bg-[#0D121F] border border-white/10 px-3.5 text-sm text-white outline-none focus:border-[#22C55E]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="block text-xs font-bold text-gray-300">
                    {t('emailLabel')}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    dir="ltr"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('emailPlaceholder')}
                    className="w-full h-11 rounded-xl bg-[#0D121F] border border-white/10 px-3.5 text-sm text-white text-start outline-none focus:border-[#22C55E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="contact-phone" className="block text-xs font-bold text-gray-300">
                    {t('phoneLabel')}
                  </label>
                  <input
                    id="contact-phone"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t('phonePlaceholder')}
                    className="w-full h-11 rounded-xl bg-[#0D121F] border border-white/10 px-3.5 text-sm text-white text-start outline-none focus:border-[#22C55E]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-topic" className="block text-xs font-bold text-gray-300">
                    {t('topicLabel')}
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full h-11 rounded-xl bg-[#0D121F] border border-white/10 px-3.5 text-sm text-white outline-none focus:border-[#22C55E]"
                  >
                    <option value="general">{t('topicGeneral')}</option>
                    <option value="partnership">{t('topicPartnership')}</option>
                    <option value="coaching">{t('topicCoaching')}</option>
                    <option value="meeting">{t('topicMeeting')}</option>
                    <option value="support">{t('topicSupport')}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-message" className="block text-xs font-bold text-gray-300">
                  {t('messageLabel')}
                </label>
                <textarea
                  id="contact-message"
                  required
                  minLength={5}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t('messagePlaceholder')}
                  className="w-full rounded-xl bg-[#0D121F] border border-white/10 p-3.5 text-sm text-white outline-none focus:border-[#22C55E]"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting || !name.trim() || !email.trim() || message.trim().length < 5}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#22C55E] px-6 py-3 text-sm font-extrabold text-black hover:brightness-110 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? t('sending') : t('submit')}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

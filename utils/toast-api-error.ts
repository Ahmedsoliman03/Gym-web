import toast from 'react-hot-toast';
import { getApiErrorCodeMessage } from './api-error-messages';

type FieldMessage = { field?: string; message?: string };

type ApiErrorEnvelope = {
    code?: string;
    message?: string;
    messages?: FieldMessage[];
    fields?: Record<string, string[]>;
};

type ApiErrorResponse = {
    error?: ApiErrorEnvelope;
    message?: string;
    messages?: FieldMessage[];
    fields?: Record<string, string[]>;
};

const collectUniqueMessages = (
    messages?: FieldMessage[],
    fields?: Record<string, string[]>
): string[] => {
    const seen = new Set<string>();
    const result: string[] = [];

    if (Array.isArray(messages)) {
        messages.forEach((m) => {
            const text = m?.message?.trim();
            if (text && !seen.has(text)) {
                seen.add(text);
                result.push(text);
            }
        });
    }

    if (result.length === 0 && fields && typeof fields === 'object') {
        Object.values(fields).forEach((list) => {
            if (!Array.isArray(list)) return;
            list.forEach((text) => {
                const trimmed = typeof text === 'string' ? text.trim() : '';
                if (trimmed && !seen.has(trimmed)) {
                    seen.add(trimmed);
                    result.push(trimmed);
                }
            });
        });
    }

    return result;
};

const formatSingleErrorMessage = (messages: string[]): string => {
    const hasEmailRegistered = messages.some((m) =>
        /email.*registered|البريد.*مسجل/i.test(m)
    );
    const hasPhoneRegistered = messages.some((m) =>
        /phone.*registered|الهاتف.*مسجل/i.test(m)
    );

    if (hasEmailRegistered && hasPhoneRegistered) {
        const isAr = typeof document !== 'undefined' && document.documentElement.lang === 'ar';
        return isAr
            ? 'البريد الإلكتروني أو رقم الهاتف مسجل بالفعل.'
            : 'Email or phone number is already registered.';
    }

    return messages[0];
};

export const toastApiError = (error: unknown, fallback: string) => {
    const data = (error as { response?: { data?: ApiErrorResponse } })?.response?.data;
    const envelope: ApiErrorEnvelope | undefined = data?.error ?? data;

    const friendly = getApiErrorCodeMessage(envelope?.code ?? data?.error?.code);
    if (friendly) {
        toast.error(friendly);
        return;
    }

    const uniqueMessages = collectUniqueMessages(envelope?.messages, envelope?.fields);
    if (uniqueMessages.length > 0) {
        toast.error(formatSingleErrorMessage(uniqueMessages));
        return;
    }

    const single = envelope?.message?.trim() || data?.message?.trim();
    toast.error(single || fallback);
};

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/utils/axios';

export interface NotificationPreferences {
    post_vote: boolean;
    post_share: boolean;
    post_save: boolean;
    post_comment: boolean;
    comment_vote: boolean;
    comment_reply: boolean;
    reply_vote: boolean;
    job_application: boolean;
    job_save: boolean;
    gym_coach_added: boolean;
}

export interface NotificationSettings {
    preferences: NotificationPreferences;
}

export type NotificationPreferencesPatch = Partial<NotificationPreferences>;

export const notificationSettingsKeys = {
    settings: ['notifications', 'settings'] as const,
};

export const getNotificationSettings = async (): Promise<NotificationSettings> => {
    const { data } = await api.get<NotificationSettings>('/api/notifications/settings');
    return data;
};

export const useNotificationSettings = () =>
    useQuery<NotificationSettings>({
        queryKey: notificationSettingsKeys.settings,
        queryFn: getNotificationSettings,
    });

export const updateNotificationSettings = async (
    preferences: NotificationPreferencesPatch,
): Promise<NotificationSettings> => {
    const { data } = await api.patch<NotificationSettings>(
        '/api/notifications/settings',
        { preferences },
    );
    return data;
};

export const useUpdateNotificationSettingsMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateNotificationSettings,
        onSuccess: (settings) => {
            queryClient.setQueryData(notificationSettingsKeys.settings, settings);
        },
    });
};

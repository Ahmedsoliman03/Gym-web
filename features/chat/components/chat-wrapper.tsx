'use client';

import dynamic from 'next/dynamic';
import { useProfileUser } from '@/features/profile/hooks/useProfileUser';

const ChatWidget = dynamic(
    () => import('./chat-widget').then((mod) => mod.ChatWidget),
    { ssr: false }
);

export function ChatWrapper() {
    const { profile } = useProfileUser();
    if (!profile) return null;
    return <ChatWidget />;
}


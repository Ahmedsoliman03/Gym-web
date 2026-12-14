import type { Story } from '@/features/stories/types';
import type { PresenceStatus } from '@/features/chat/types';
import type {
    CoachTransformation,
    ProfilePlan,
    SocialMediaLink,
} from '@/features/profile/types';

export interface Coach {
    id: string;
    fullName: string;
    experienceYears: number;
    specialization: string[];
    photo: string | null;
    city?: string;
    area?: string;
    isCurrentUser?: boolean;
    isCertified?: boolean;
}

export type CertificationFilter = 'all' | 'certified' | 'uncertified';

export interface CoachCertification {
    id?: string;
    file: string;
    createdAt?: string;
}

export interface CoachDetail {
    id: string;
    userId: string;
    fullName: string;
    experienceYears: number;
    numberOfClients?: number;
    specialization: string[];
    description: string;
    photo: string | null;
    certifications: CoachCertification[];
    plans?: ProfilePlan[];
    transformations?: CoachTransformation[];
    stories?: Story[];
    status?: PresenceStatus;
    socialMedia?: SocialMediaLink[];
}

export interface CoachDetailViewProps {
    id: string;
}

export interface CoachesFilterProps {
    searchQuery: string;
    setSearchQuery: (val: string) => void;
    selectedSpecialty: string;
    setSelectedSpecialty: (val: string) => void;
    experience: string;
    setExperience: (val: string) => void;
    certificationFilter: CertificationFilter;
    setCertificationFilter: (val: CertificationFilter) => void;
    city: string;
    setCity: (val: string) => void;
    area: string;
    setArea: (val: string) => void;
    onDetectLocation: () => void;
    isDetectingLocation?: boolean;
    isLocationActive?: boolean;
    onResetLocation?: () => void;
}

export interface ExperienceDropdownProps {
    value: string;
    onChange: (val: string) => void;
    placeholder: string;
    onClear?: () => void;
}

export interface SpecializationDropdownProps {
    value: string;
    onChange: (val: string) => void;
    options: string[];
    placeholder: string;
    onClear?: () => void;
}

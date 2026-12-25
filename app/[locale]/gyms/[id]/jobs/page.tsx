import { GymOpenJobsView } from '@/features/jobs/components/gym-open-jobs-view';

interface GymJobsPageProps {
  params: Promise<{ id: string; locale: string }>;
}

export default async function GymJobsPage({ params }: GymJobsPageProps) {
  const { id } = await params;
  return <GymOpenJobsView gymId={id} />;
}

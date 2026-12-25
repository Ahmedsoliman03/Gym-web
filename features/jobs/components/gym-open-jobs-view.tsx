'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { PageHeader } from '@/components/ui/page-header';
import { useGym } from '@/features/gyms/services/gyms.service';
import { useJobs } from '../services/jobs.service';
import { JobsList } from './jobs-list';

const styles = {
  page: 'pt-20 sm:pt-24 pb-12 px-3 sm:px-6 md:px-12',
  backWrapper: 'max-w-7xl mx-auto mb-6',
  backLink:
    'inline-flex items-center gap-2 text-sm font-bold text-foreground/60 hover:text-primary transition-colors',
  inner: 'max-w-4xl mx-auto mt-8 sm:mt-12',
};

export function GymOpenJobsView({ gymId }: { gymId: string }) {
  const t = useTranslations('Jobs');
  const { data: gym } = useGym(gymId);
  const { data: jobs, isLoading, isError } = useJobs();

  const gymOpenJobs = useMemo(
    () => (jobs ?? []).filter((job) => job.gym?.id === gymId && job.status === 'open'),
    [jobs, gymId],
  );

  return (
    <div className={styles.page}>
      <div className={styles.backWrapper}>
        <Link href={`/gyms/${gymId}`} className={styles.backLink}>
          <ArrowLeft size={16} />
          <span>{t('backToGymProfile')}</span>
        </Link>
      </div>

      <PageHeader
        title={gym?.gymName || t('gymJobsTitle')}
        highlight={t('gymJobsHighlight')}
        description={t('gymJobsDescription')}
        statsCount={gymOpenJobs.length.toString()}
        statsLabel={t('gymJobsStatsLabel')}
        showDivider
      />

      <div className={styles.inner}>
        <JobsList
          jobs={gymOpenJobs}
          isLoading={isLoading}
          isError={isError}
          emptyLabel={t('gymJobsEmpty')}
          errorLabel={t('feedFailed')}
        />
      </div>
    </div>
  );
}

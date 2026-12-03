import { BarChart, SplitBar } from '@/components/Charts';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import { todayISO } from '@/lib/age';
import { BARANGAY } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { computeDashboardStats } from '@/lib/stats';
import { listHouseholds } from '@/lib/store/households';
import { listResidents } from '@/lib/store/residents';

export const metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const [residents, households] = await Promise.all([listResidents(), listHouseholds()]);
  const today = todayISO();
  const { totals, byPurok, bySex, byAgeGroup } = computeDashboardStats(residents, households, today);

  const shareOfResidents = (count) =>
    totals.residents > 0 ? `${Math.round((count / totals.residents) * 100)}% of residents` : undefined;
  const averageSize = totals.households > 0 ? (totals.residents / totals.households).toFixed(1) : '0';

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Population overview of ${BARANGAY.name}, ${BARANGAY.city}, as of ${formatDate(today, 'long')}.`}
      />

      <section className="stat-grid" aria-label="Totals">
        <StatCard label="Residents" value={totals.residents} href="/residents" />
        <StatCard
          label="Households"
          value={totals.households}
          note={`${averageSize} members on average`}
          href="/households"
          accent="#0f766e"
        />
        <StatCard
          label="Registered voters"
          value={totals.voters}
          note={shareOfResidents(totals.voters)}
          href="/residents?voter=yes"
          accent="#17703a"
        />
        <StatCard
          label="Senior citizens (60+)"
          value={totals.seniors}
          note={shareOfResidents(totals.seniors)}
          accent="#b7791f"
        />
        <StatCard
          label="Minors (under 18)"
          value={totals.minors}
          note={shareOfResidents(totals.minors)}
          accent="#6d28d9"
        />
        <StatCard
          label="Persons with disability"
          value={totals.pwd}
          note={shareOfResidents(totals.pwd)}
          accent="#b42318"
        />
      </section>

      <div className="card-grid">
        <BarChart title="Residents per purok" data={byPurok} />
        <BarChart title="Age groups" data={byAgeGroup} color="#0f766e" />
        <SplitBar title="Male / female" data={bySex} />
      </div>
    </>
  );
}

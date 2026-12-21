import { useSimulatedLoad } from '../../context/hooks';
import ReportsPanel from '../../components/ReportsPanel';
import { Loading, PageHeader } from '../../components/ui';

// SIP Forms 03 and 04 compiled from system records (FR-5.01 – FR-5.04).
export default function SipReports() {
  const ready = useSimulatedLoad();
  if (!ready) return <Loading />;
  return (
    <div className="stack">
      <PageHeader title="SIP Reports" subtitle="Drafts compiled from system records for CHEDRO-10. Download or print them; certification, signatures and submission happen on paper." />
      <ReportsPanel editable />
    </div>
  );
}

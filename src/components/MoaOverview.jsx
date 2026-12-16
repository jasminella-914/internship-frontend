import { useAuth, useData } from '../context/hooks';
import { scopedDeployments } from '../utils/selectors';
import { formatDate, fullName, moaCompliance } from '../utils/helpers';
import { Card, DataTable, StatusBadge } from './ui';

// Read-only MOA + deployment view for the Chairperson (own program) and
// OVCAA (all programs). FR-2.04, FR-2.05.
export default function MoaOverview({ showDeployments = true }) {
  const { user } = useAuth();
  const { db } = useData();
  const deps = scopedDeployments(db, user);
  const hteIds = new Set(deps.map((d) => d.deployment.hte_id));
  // OVCAA sees every MOA; the Chairperson sees MOAs of HTEs used by the program.
  const moaRows = db.moas
    .filter((m) => user.role_id === 4 || hteIds.has(m.hte_id))
    .map((m) => ({
      ...m,
      hte: db.htes.find((h) => h.hte_id === m.hte_id),
      linked: db.deployments.filter((d) => d.moa_id === m.moa_id).length,
      compliance: moaCompliance(m),
    }));

  return (
    <>
      <Card title="MOA Records">
        <DataTable
          rowKey="moa_id"
          rows={moaRows}
          empty="No MOA records."
          columns={[
            { key: 'hte', label: 'HTE', render: (m) => m.hte?.company_name },
            { key: 'moa_code', label: 'MOA Code' },
            { key: 'status', label: 'Status', render: (m) => <StatusBadge status={m.status} /> },
            { key: 'date_sent', label: 'Sent', render: (m) => formatDate(m.date_sent) },
            { key: 'date_executed', label: 'Executed', render: (m) => formatDate(m.date_executed) },
            { key: 'expiration_date', label: 'Expires', render: (m) => formatDate(m.expiration_date) },
            { key: 'is_notarized', label: 'Notarized', render: (m) => (m.is_notarized ? 'Yes' : 'No') },
            { key: 'linked', label: 'Linked Deployments' },
            { key: 'flag', label: 'Compliance', render: (m) => <StatusBadge status={m.compliance.label} tone={m.compliance.tone} /> },
          ]}
        />
      </Card>
      {showDeployments && (
        <Card title="Deployments">
          <DataTable
            rowKey={(d) => d.deployment.deployment_id}
            rows={deps}
            empty="No deployments."
            columns={[
              { key: 'student', label: 'Student', render: (d) => fullName(d.user) },
              { key: 'program', label: 'Program', render: (d) => d.program?.program_name },
              { key: 'hte', label: 'HTE', render: (d) => d.hte?.company_name },
              { key: 'sy', label: 'School Year', render: (d) => d.deployment.school_year },
              { key: 'moa', label: 'MOA', render: (d) => <StatusBadge status={d.compliance.label} tone={d.compliance.tone} /> },
              { key: 'so', label: 'Special Order', render: (d) => <StatusBadge status={d.deployment.special_order_status} /> },
              { key: 'status', label: 'Deployment', render: (d) => <StatusBadge status={d.deployment.status} /> },
            ]}
          />
        </Card>
      )}
    </>
  );
}

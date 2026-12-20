import { Link } from 'react-router-dom';
import { useData, useSimulatedLoad } from '../../context/hooks';
import { Card, Loading, PageHeader, StatCard } from '../../components/ui';
import RequirementReview from '../../components/RequirementReview';

// OVCSAS: ONLY pre-deployment welfare documents (medical certificate,
// parental consent, insurance). No DTR, journal, evaluation or grade pages.

export function OvcsasDashboard() {
  const ready = useSimulatedLoad();
  const { db } = useData();
  if (!ready) return <Loading />;

  // OVCSAS verifies requirements 5–8 (revised design).
  const sensitiveIds = db.requirementTypes.filter((t) => t.verifier === 'OVCSAS').map((t) => t.requirement_type_id);
  // Count the same students the verification queue shows: approved placements
  // that are not yet completed. Completed interns' documents are archived.
  const queueDeploymentIds = new Set(
    db.deployments
      .filter((d) => d.placement_status === 'Approved' && d.status !== 'Completed')
      .map((d) => d.deployment_id),
  );
  const welfare = db.studentRequirements.filter(
    (r) => sensitiveIds.includes(r.requirement_type_id) && queueDeploymentIds.has(r.deployment_id),
  );
  const count = (s) => welfare.filter((r) => r.status === s).length;

  return (
    <>
      <PageHeader title="OVCSAS Dashboard" subtitle="Pre-deployment student welfare clearance" />
      <div className="stat-grid">
        <StatCard label="Waiting for verification" value={count('Submitted')} tone={count('Submitted') ? 'danger' : undefined} />
        <StatCard label="Returned to students" value={count('Returned')} />
        <StatCard label="Not yet uploaded" value={count('Pending')} />
        <StatCard label="Verified" value={count('Verified')} tone="success" />
      </div>
      <Card title="Your scope">
        <p className="small">You can view and verify only: {db.requirementTypes.filter((t) => t.verifier === 'OVCSAS').map((t) => t.name).join(', ')}.</p>
        <Link className="btn" to="/ovcsas/verify">Open Pre-Deployment Docs</Link>
      </Card>
    </>
  );
}

export function OvcsasDocuments() {
  return (
    <>
      <PageHeader title="Pre-Deployment Documents" subtitle="Medical certificates, notarized parental consents, and student accident insurance." />
      <RequirementReview scope="ovcsas" title="Welfare Document Verification Queue" />
    </>
  );
}

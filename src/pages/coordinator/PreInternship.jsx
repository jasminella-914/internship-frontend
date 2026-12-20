import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { activeMoaForHte, scopedDeployments, usedSlots } from '../../utils/selectors';
import { TODAY, fullName } from '../../utils/helpers';
import { Card, DataTable, Loading, PageHeader, StatusBadge } from '../../components/ui';
import RequirementReview from '../../components/RequirementReview';

const DEPLOYMENT_STATUSES = ['Pending', 'Cleared', 'Ongoing', 'Terminated']; // 'Completed' is set by grade release (FR-4.06)

// FR-2.03 placement approval, FR-2.07 verification, FR-2.09 Special Order + deployment status.
export default function PreInternship() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, update, insert, audit } = useData();
  const toast = useToast();
  const [picked, setPicked] = useState({}); // deployment_id -> supervisor_id
  if (!ready) return <Loading />;

  const deps = scopedDeployments(db, user);
  const requests = deps.filter((d) => d.deployment.placement_status === 'Requested');
  const approved = deps.filter((d) => d.deployment.placement_status === 'Approved' && d.deployment.status !== 'Completed');

  function approve(d) {
    if (d.hte.status !== 'Active') { toast.show('Activate this proposed HTE in "MOA & HTEs" first.', 'danger'); return; }
    if (usedSlots(db, d.hte.hte_id) > d.hte.slot_capacity) { toast.show('This HTE has no available slots.', 'danger'); return; }
    const supervisorId = picked[d.deployment.deployment_id] ? Number(picked[d.deployment.deployment_id]) : null;
    const moa = activeMoaForHte(db, d.hte.hte_id);
    update('deployments', d.deployment.deployment_id, { placement_status: 'Approved', supervisor_id: supervisorId, moa_id: moa?.moa_id ?? null, coordinator_id: user.user_id });
    // The checklist exists since orientation (revised design). Link it to this
    // deployment and add any requirement type the student does not have yet (FR-2.06).
    db.studentRequirements
      .filter((r) => r.student_id === d.deployment.student_id && r.deployment_id == null)
      .forEach((r) => update('studentRequirements', r.requirement_id, { deployment_id: d.deployment.deployment_id }));
    db.requirementTypes
      .filter((t) => !db.studentRequirements.some((r) => r.student_id === d.deployment.student_id && r.requirement_type_id === t.requirement_type_id))
      .forEach((t) => insert('studentRequirements', {
        student_id: d.deployment.student_id, deployment_id: d.deployment.deployment_id, requirement_type_id: t.requirement_type_id,
        file_path: null, status: 'Pending', remarks: null, submitted_at: null, verified_by: null, verified_at: null,
      }));
    audit(user.user_id, 'Approved student placement', 'Deployments', d.deployment.deployment_id);
    toast.show(`Placement approved for ${fullName(d.user)}.${moa?.status === 'Executed' ? '' : ' Note: the MOA is not executed — the deployment is flagged.'}`);
  }

  function changeStatus(d, status) {
    const allVerified = d.requirements.length > 0 && d.verifiedCount === d.requirements.length;
    if (['Cleared', 'Ongoing'].includes(status) && !allVerified) { toast.show('All requirements must be Verified first.', 'danger'); return; }
    if (status === 'Ongoing' && d.deployment.special_order_status !== 'Issued') { toast.show('Record the Special Order as Issued first.', 'danger'); return; }
    update('deployments', d.deployment.deployment_id, { status, start_date: status === 'Ongoing' && !d.deployment.start_date ? TODAY : d.deployment.start_date });
    audit(user.user_id, `Deployment status set to ${status}`, 'Deployments', d.deployment.deployment_id);
    toast.show(`Deployment status updated to ${status}.`);
  }

  function changeSo(d, value) {
    update('deployments', d.deployment.deployment_id, { special_order_status: value });
    audit(user.user_id, `Special Order status set to ${value}`, 'Deployments', d.deployment.deployment_id);
    toast.show(`Special Order marked as ${value}.`);
  }

  return (
    <>
      <PageHeader title="Pre-Internship Clearance & Deployment" subtitle="Approve placements, audit documents, and track Special Orders." />

      <Card title="Placement Requests">
        <DataTable
          rowKey={(d) => d.deployment.deployment_id}
          rows={requests}
          empty="No pending placement requests."
          columns={[
            { key: 'student', label: 'Student', render: (d) => (<><strong>{fullName(d.user)}</strong><div className="muted small">{d.student.student_no}</div></>) },
            { key: 'hte', label: 'Requested HTE', render: (d) => (<>{d.hte.company_name}{d.hte.status !== 'Active' && <div><StatusBadge status="Proposed (inactive)" tone="warning" /></div>}</>) },
            { key: 'slots', label: 'Slots used', render: (d) => `${usedSlots(db, d.hte.hte_id)} / ${d.hte.slot_capacity}` },
            {
              key: 'sup', label: 'Assign supervisor', render: (d) => {
                const options = db.hteSupervisors.filter((s) => s.hte_id === d.hte.hte_id);
                return options.length ? (
                  <select value={picked[d.deployment.deployment_id] || ''} onChange={(e) => setPicked({ ...picked, [d.deployment.deployment_id]: e.target.value })} aria-label="Supervisor">
                    <option value="">— none yet —</option>
                    {options.map((s) => <option key={s.supervisor_id} value={s.supervisor_id}>{fullName(db.users.find((u) => u.user_id === s.supervisor_id))}</option>)}
                  </select>
                ) : <span className="muted small">No supervisor account yet</span>;
              },
            },
            { key: 'act', label: 'Action', render: (d) => <button type="button" className="btn btn-sm btn-success" onClick={() => approve(d)}>Approve</button> },
          ]}
        />
      </Card>

      <RequirementReview scope="coordinator" />

      <Card title="Special Order & Deployment Status">
        <DataTable
          rowKey={(d) => d.deployment.deployment_id}
          rows={approved}
          empty="No approved deployments."
          columns={[
            { key: 'student', label: 'Student', render: (d) => fullName(d.user) },
            { key: 'hte', label: 'HTE', render: (d) => d.hte.company_name },
            { key: 'moa', label: 'MOA', render: (d) => <StatusBadge status={d.compliance.label} tone={d.compliance.tone} /> },
            { key: 'req', label: 'Verified', render: (d) => `${d.verifiedCount} / ${d.requirements.length}` },
            {
              key: 'so', label: 'Special Order', render: (d) => (
                <select value={d.deployment.special_order_status} onChange={(e) => changeSo(d, e.target.value)} aria-label="Special Order status">
                  <option>Not issued</option><option>Issued</option>
                </select>
              ),
            },
            {
              key: 'status', label: 'Deployment', render: (d) => (
                <select value={d.deployment.status} onChange={(e) => changeStatus(d, e.target.value)} aria-label="Deployment status">
                  {DEPLOYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              ),
            },
          ]}
        />
      </Card>
    </>
  );
}

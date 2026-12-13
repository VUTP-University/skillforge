import AdminSubmissionsTable from "../AdminSubmissionsTable";
import AdminContractSubmissionsTable from "../AdminContractSubmissionsTable";
import { SegmentedTabs } from "./adminUi";

/* Every user's graded runs — Jobs and Contracts side by side behind a toggle.
   Shared by the admin dashboard and the moderator dashboard. `kind` is
   controlled by the parent so it can live in the URL. */

const KINDS = [
  { value: "jobs",      label: "Jobs" },
  { value: "contracts", label: "Contracts" },
];

export default function SubmissionsSection({ kind = "jobs", onKindChange }) {
  return (
    <div className="space-y-4">
      <SegmentedTabs options={KINDS} value={kind} onChange={onKindChange} ariaLabel="Submission type" />
      <div>
        {kind === "contracts" ? <AdminContractSubmissionsTable /> : <AdminSubmissionsTable />}
      </div>
    </div>
  );
}

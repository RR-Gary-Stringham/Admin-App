import { redirect } from "next/navigation";
import {
  PageHeader,
  PageStack,
} from "../../../components/admin-shell/page-layout.tsx";
import { TenantsPanel } from "../../../components/system/TenantsPanel.tsx";
import { getAdminSession } from "../../../lib/session.ts";

export const dynamic = "force-dynamic";

export default async function TenantsPage() {
  const session = await getAdminSession();
  if (!session || session.systemRole !== "system_admin") redirect("/");

  return (
    <PageStack>
      <PageHeader
        breadcrumb={[{ label: "System Administration" }, { label: "Tenants" }]}
        title="Tenants"
        description="Manage tenant identities and configuration."
      />
      <TenantsPanel />
    </PageStack>
  );
}

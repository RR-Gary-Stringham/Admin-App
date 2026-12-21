import { redirect } from "next/navigation";
import {
  PageHeader,
  PageStack,
} from "../../../components/admin-shell/page-layout.tsx";
import { ComponentLibraryPanel } from "../../../components/system/ComponentLibraryPanel.tsx";
import { getAdminSession } from "../../../lib/session.ts";
import { loadThemeTokenMap } from "../../../lib/theme-token-map.ts";

export const dynamic = "force-dynamic";

export default async function ComponentLibraryPage() {
  const session = await getAdminSession();
  if (!session || session.systemRole !== "system_admin") redirect("/");

  const tokenMap = await loadThemeTokenMap();

  return (
    <PageStack>
      <PageHeader
        breadcrumb={[
          { label: "System Administration" },
          { label: "Component Library" },
        ]}
        title="Component Library"
        description="Manage shared components and tenant theme configuration."
      />
      <ComponentLibraryPanel tokenMap={tokenMap} />
    </PageStack>
  );
}

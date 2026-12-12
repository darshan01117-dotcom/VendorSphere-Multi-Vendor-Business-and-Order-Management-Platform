import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import DashboardHeader from "./DashboardHeader.jsx";
import Breadcrumbs from "./Breadcrumbs.jsx";

export default function DashboardLayout({
  roleLabel,
  links = [],
  breadcrumbs = [],
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        title={roleLabel}
        links={links}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          roleLabel={roleLabel}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6">
          <Breadcrumbs items={breadcrumbs} />
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
}

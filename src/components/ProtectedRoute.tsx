import React from "react";
import { Link } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { useStation } from "@/contexts/StationContext";
import { Empty, Page } from "@/components/console/kit";

/** Pages that change the system (cameras, wards, rules) are for administrators. */
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { view } = useStation();
  if (view === "admin") return <>{children}</>;
  return (
    <Page>
      <Empty
        icon={LockKeyhole}
        title="For administrators"
        body="Connecting cameras and setting up wards is done by the hospital's administrators. Ask yours, or switch roles in Settings to try it."
        action={
          <Link to="/settings" className="btn btn--ghost">
            Open Settings
          </Link>
        }
      />
    </Page>
  );
}

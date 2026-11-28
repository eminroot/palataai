import React from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Empty, Page } from "@/components/console/kit";

/**
 * The console's door: signed in, or off to the sign-in page and back here after.
 */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <>{children}</>;
}

/** Pages that change the system (cameras, wards, rules) are for administrators. */
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { accountType } = useAuth();
  if (accountType === "admin") return <>{children}</>;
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

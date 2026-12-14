"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DriverDocumentRecord } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils";
import { FileLock2 } from "lucide-react";

export default function DriverDocumentsPage() {
  const [documents, setDocuments] = React.useState<DriverDocumentRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then(async (me) => {
        const driverId = me?.data?.user?.driverId;
        if (driverId) {
          const dRes = await fetch(`/api/drivers/${driverId}`);
          const dJson = await dRes.json();
          if (dJson?.ok) setDocuments(dJson.data.documents || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Verification Documents
        </h1>
        <p className="text-sm text-slate-500">
          Stored in a restricted-access Google Drive vault. Never shared
          publicly.
        </p>
      </div>

      {loading ? (
        <div className="h-36 animate-pulse rounded-xl bg-slate-200/70" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {documents.map((doc) => (
            <Card key={doc.documentId}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm">
                  {doc.documentType.replace(/_/g, " ")}
                </CardTitle>
                <Badge
                  tone={
                    doc.verificationStatus === "VERIFIED"
                      ? "success"
                      : doc.verificationStatus === "REJECTED"
                        ? "danger"
                        : "warning"
                  }
                >
                  {doc.verificationStatus}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-slate-600">
                <p className="flex items-center gap-1.5 font-medium text-slate-900">
                  <FileLock2 className="h-4 w-4 text-emerald-600" />
                  {doc.fileName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {doc.restrictedAccessNote}
                </p>
                <p className="text-[11px] text-slate-400">
                  Uploaded: {formatDateTime(doc.uploadedAt)}
                </p>
                {doc.rejectionReason && (
                  <p className="text-red-600 font-medium">
                    Rejection Note: {doc.rejectionReason}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

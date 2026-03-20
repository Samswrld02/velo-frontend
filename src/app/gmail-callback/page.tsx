"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import api from "@/api/client";

function GmailCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"processing" | "success" | "error">(
    "processing",
  );
  const [errorMessage, setErrorMessage] = useState("");

  const exchange = useCallback(async () => {
    const code = searchParams.get("code");
    const state = searchParams.get("state"); // inbox_id
    const error = searchParams.get("error");

    if (error || !code || !state) {
      setStatus("error");
      setErrorMessage(
        error
          ? `Google-fout: ${error}`
          : "Ongeldige callback parameters.",
      );
      return;
    }

    try {
      await api.post("/gmail/oauth/exchange", {
        code,
        inbox_id: state,
        redirect_uri: `${window.location.origin}/gmail-callback`,
      });
      setStatus("success");
      setTimeout(() => router.push("/koppelingen"), 2000);
    } catch {
      setStatus("error");
      setErrorMessage(
        "Verbinding met Gmail mislukt. Probeer het opnieuw.",
      );
    }
  }, [searchParams, router]);

  useEffect(() => {
    exchange();
  }, [exchange]);

  return (
    <div className="center" style={{ minHeight: "100vh" }}>
      <div className="stack stack--gap-2" style={{ textAlign: "center" }}>
        {status === "processing" && (
          <>
            <Loader2 className="gmail-callback__spinner text-muted" style={{ height: "3rem", width: "3rem", margin: "0 auto" }} />
            <p className="text-muted">
              Gmail verbinding verwerken...
            </p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle style={{ height: "3rem", width: "3rem", margin: "0 auto", color: "var(--color-status-resolved)" }} />
            <p style={{ fontWeight: 500 }}>Gmail verbonden!</p>
            <p className="text-muted text-caption">
              Je wordt doorgestuurd...
            </p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle style={{ height: "3rem", width: "3rem", margin: "0 auto", color: "var(--color-destructive)" }} />
            <p style={{ fontWeight: 500, color: "var(--color-destructive)" }}>{errorMessage}</p>
            <button
              onClick={() => router.push("/koppelingen")}
              className="gmail-callback__link"
              style={{ fontSize: "0.875rem", color: "var(--color-primary)", textDecoration: "underline", background: "none", border: "none", cursor: "pointer" }}
            >
              Terug naar koppelingen
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function GmailCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="center" style={{ minHeight: "100vh" }}>
          <Loader2 className="text-muted" style={{ height: "3rem", width: "3rem", animation: "spin 1s linear infinite" }} />
        </div>
      }
    >
      <GmailCallbackContent />
    </Suspense>
  );
}

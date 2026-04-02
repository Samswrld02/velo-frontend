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

  const returnTo = typeof window !== "undefined"
    ? sessionStorage.getItem("gmailCallbackReturnTo") ?? "/integrations"
    : "/integrations";

  const handleBack = useCallback(() => router.push(returnTo), [router, returnTo]);

  const exchange = useCallback(async () => {
    const code = searchParams.get("code");
    const rawState = searchParams.get("state");
    const error = searchParams.get("error");

    if (error || !code || !rawState) {
      setStatus("error");
      setErrorMessage(
        error
          ? `Google-fout: ${error}`
          : "Ongeldige callback parameters.",
      );
      return;
    }

    // state is "inboxId:orgId" — restore the org context for the API call
    const [inboxId, orgId] = rawState.split(":");
    if (orgId) {
      localStorage.setItem("currentOrganizationId", orgId);
    }

    try {
      await api.post("/gmail/oauth/exchange", {
        code,
        inbox_id: inboxId,
        redirect_uri: `${window.location.origin}/gmail-callback`,
      });
      setStatus("success");
      sessionStorage.removeItem("gmailCallbackReturnTo");
      setTimeout(() => router.push(returnTo), 2000);
    } catch (err: unknown) {
      setStatus("error");
      const axiosMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message;
      setErrorMessage(
        axiosMsg ?? "Verbinding met Gmail mislukt. Probeer het opnieuw.",
      );
    }
  }, [searchParams, router, returnTo]);

  useEffect(() => {
    exchange();
  }, [exchange]);

  return (
    <div className="gmail-callback">
      <div className="gmail-callback__content">
        {status === "processing" && (
          <>
            <Loader2 className="gmail-callback__spinner" />
            <p className="gmail-callback__text">
              Gmail verbinding verwerken...
            </p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle className="gmail-callback__icon gmail-callback__icon--success" />
            <p className="gmail-callback__title">Gmail verbonden!</p>
            <p className="gmail-callback__caption">
              Je wordt doorgestuurd...
            </p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle className="gmail-callback__icon gmail-callback__icon--error" />
            <p className="gmail-callback__title gmail-callback__title--error">{errorMessage}</p>
            <button
              onClick={handleBack}
              className="gmail-callback__link"
            >
              Terug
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
        <div className="gmail-callback">
          <Loader2 className="gmail-callback__spinner" />
        </div>
      }
    >
      <GmailCallbackContent />
    </Suspense>
  );
}

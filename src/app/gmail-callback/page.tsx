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
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center space-y-4">
        {status === "processing" && (
          <>
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-muted-foreground" />
            <p className="text-muted-foreground">
              Gmail verbinding verwerken...
            </p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle className="h-12 w-12 mx-auto text-green-500" />
            <p className="font-medium">Gmail verbonden!</p>
            <p className="text-sm text-muted-foreground">
              Je wordt doorgestuurd...
            </p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle className="h-12 w-12 mx-auto text-red-500" />
            <p className="font-medium text-red-600">{errorMessage}</p>
            <button
              onClick={() => router.push("/koppelingen")}
              className="text-sm text-primary underline"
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
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <GmailCallbackContent />
    </Suspense>
  );
}

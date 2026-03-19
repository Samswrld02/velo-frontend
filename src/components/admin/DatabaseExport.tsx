"use client";

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { Download, Loader2 } from "lucide-react";
import { getAdminUsers, getAdminOrganizations } from "@/api/admin";
import { getInboxes } from "@/api/inboxes";
import { getEmailTemplates } from "@/api/emailTemplates";
import { getAutomationRules } from "@/api/automation";
import { getEmailBlockPatterns } from "@/api/emailBlockPatterns";
import { Button } from "@/components/ui/button";

export function DatabaseExport() {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    try {
      const [users, organizations, inboxes, templates, rules, patterns] =
        await Promise.all([
          getAdminUsers(1, 1000),
          getAdminOrganizations(1, 1000),
          getInboxes(),
          getEmailTemplates(),
          getAutomationRules(),
          getEmailBlockPatterns(),
        ]);

      const exportData = {
        exported_at: new Date().toISOString(),
        _meta: {
          users_total: users.meta.total,
          users_exported: users.data.length,
          organizations_total: organizations.meta.total,
          organizations_exported: organizations.data.length,
          truncated: users.data.length < users.meta.total || organizations.data.length < organizations.meta.total,
        },
        users: users.data,
        organizations: organizations.data,
        inboxes,
        email_templates: templates,
        automation_rules: rules,
        email_block_patterns: patterns,
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `velo-export-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 100);

      toast.success("Data geëxporteerd.");
    } catch {
      toast.error("Kon data niet exporteren.");
    } finally {
      setIsExporting(false);
    }
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Database Export</h2>
      <p className="text-sm text-muted-foreground">
        Exporteer alle beheerdata als JSON-bestand. Dit bevat gebruikers,
        organisaties, inboxen, e-mailtemplates, automatiseringsregels en
        blokkeerpatronen.
      </p>
      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
        <div className="space-y-2">
          <p className="text-sm">
            De export bevat maximaal 1000 rijen per categorie. Voor een
            volledige database-export, gebruik de Laravel-backend CLI.
          </p>
          <Button onClick={handleExport} disabled={isExporting}>
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isExporting ? "Exporteren..." : "Exporteer als JSON"}
          </Button>
        </div>
      </div>
    </div>
  );
}

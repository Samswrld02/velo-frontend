"use client";

import { useCallback, useState } from "react";
import { FileText, Globe } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import type { EmailTemplate } from "@/api/types";

interface TemplatePickerProps {
  templates: EmailTemplate[];
  onSelect: (template: EmailTemplate) => void;
}

export function TemplatePicker({ templates, onSelect }: TemplatePickerProps) {
  const [open, setOpen] = useState(false);

  const handleSelect = useCallback(
    (template: EmailTemplate) => () => {
      onSelect(template);
      setOpen(false);
    },
    [onSelect],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="ghost" size="sm" type="button" />}>
        <FileText className="icon icon--sm" />
        Sjabloon
      </PopoverTrigger>
      <PopoverContent align="start" side="top" className="template-picker">
        {templates.length === 0 ? (
          <p className="template-picker__empty">Geen sjablonen beschikbaar.</p>
        ) : (
          <ul className="template-picker__list">
            {templates.map((template) => (
              <li key={template.id}>
                <button
                  type="button"
                  className="template-picker__item"
                  onClick={handleSelect(template)}
                >
                  <span className="template-picker__item-name">{template.name}</span>
                  {template.organization_id === null && (
                    <Globe className="template-picker__item-global icon icon--xs" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

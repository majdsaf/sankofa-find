"use client";

import { X } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { cn, inputStyles } from "./ui";

interface Props {
  id: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  max?: number;
  suggestions?: string[];
  invalid?: boolean;
  describedBy?: string;
}

/** Type a value and press Enter or comma. Backspace on an empty field removes the last chip. */
export function TagInput({ id, values, onChange, placeholder, max = 10, suggestions, invalid, describedBy }: Props) {
  const listId = useId();
  const [draft, setDraft] = useState("");

  function add(raw: string): void {
    const value = raw.trim().replace(/,+$/, "").trim();
    if (!value || values.length >= max) return;
    if (values.some((existing) => existing.toLowerCase() === value.toLowerCase())) return;
    onChange([...values, value]);
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && draft === "" && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  }

  return (
    <div className="space-y-2">
      {values.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Added">
          {values.map((value) => (
            <li key={value} className="inline-flex items-center gap-1 rounded-full bg-ink py-1 pl-3 pr-1.5 text-sm text-paper">
              {value}
              <button
                type="button"
                onClick={() => onChange(values.filter((existing) => existing !== value))}
                className="rounded-full p-0.5 hover:bg-paper/20"
                aria-label={`Remove ${value}`}
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        id={id}
        type="text"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => add(draft)}
        list={suggestions ? listId : undefined}
        placeholder={values.length >= max ? `Limit of ${max} reached` : placeholder}
        disabled={values.length >= max}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        className={cn(inputStyles, "h-11")}
      />
      {suggestions ? (
        <datalist id={listId}>
          {suggestions.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      ) : null}
    </div>
  );
}

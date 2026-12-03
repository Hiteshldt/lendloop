"use client";

import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CircleAlert } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { CATEGORIES, CATEGORY_LABELS, CONDITIONS, CONDITION_LABELS, LIMITS } from "@/convex/lib/domain";
import type { ToolCategory, ToolCondition } from "@/convex/lib/validators";
import { errorMessage } from "@/lib/errors";
import { Button, ButtonLink } from "@/components/ui/button";
import { SelectField, TextArea, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/states";

type Values = { name: string; category: ToolCategory | ""; condition: ToolCondition | ""; description: string };

function validate(values: Values) {
  const errors: Partial<Record<keyof Values, string>> = {};
  const name = values.name.trim();
  if (name.length < LIMITS.toolName.min) errors.name = "Give your tool a name, e.g. “Cordless drill”.";
  else if (name.length > LIMITS.toolName.max) errors.name = `Keep the name under ${LIMITS.toolName.max} characters.`;
  if (!values.category) errors.category = "Choose a category so people can find it.";
  if (!values.condition) errors.condition = "Let borrowers know what condition it's in.";
  const description = values.description.trim();
  if (description.length < LIMITS.toolDescription.min) {
    errors.description = `Add a short description (at least ${LIMITS.toolDescription.min} characters).`;
  } else if (description.length > LIMITS.toolDescription.max) {
    errors.description = `Keep the description under ${LIMITS.toolDescription.max} characters.`;
  }
  return errors;
}

export function ToolForm({
  toolId,
  initial,
}: {
  toolId?: Id<"tools">;
  initial?: { name: string; category: ToolCategory; condition: ToolCondition; description: string };
}) {
  const router = useRouter();
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const [values, setValues] = useState<Values>(
    initial ?? { name: "", category: "", condition: "", description: "" },
  );
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const errors = touched ? validate(values) : {};

  const set = <K extends keyof Values>(key: K) =>
    (event: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: event.target.value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    setServerError(null);
    if (Object.keys(validate(values)).length > 0 || !values.category || !values.condition) return;
    setSubmitting(true);
    const payload = {
      name: values.name,
      description: values.description,
      category: values.category,
      condition: values.condition,
    };
    try {
      if (toolId) {
        await update({ toolId, ...payload });
        toast.success("Listing updated");
      } else {
        await create(payload);
        toast.success("Your tool is listed", { description: "Neighbours can now find it and ask to borrow it." });
      }
      router.push("/listings");
    } catch (error) {
      setServerError(errorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-2xl space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-7">
      {serverError && (
        <Notice tone="danger" icon={CircleAlert}>
          <span role="alert">{serverError}</span>
        </Notice>
      )}
      <TextField
        label="Tool name"
        value={values.name}
        onChange={set("name")}
        maxLength={LIMITS.toolName.max}
        placeholder="e.g. Cordless drill"
        autoComplete="off"
        error={errors.name}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Category" value={values.category} onChange={set("category")} error={errors.category}>
          <option value="" disabled>
            Choose a category
          </option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </SelectField>
        <SelectField label="Condition" value={values.condition} onChange={set("condition")} error={errors.condition}>
          <option value="" disabled>
            Choose a condition
          </option>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {CONDITION_LABELS[c]}
            </option>
          ))}
        </SelectField>
      </div>
      <TextArea
        label="Short description"
        value={values.description}
        onChange={set("description")}
        maxLength={LIMITS.toolDescription.max}
        rows={4}
        placeholder="What's included, anything borrowers should know, how to collect it."
        hint={`${values.description.trim().length}/${LIMITS.toolDescription.max} characters. Don't include your address or phone number.`}
        error={errors.description}
      />
      <div className="flex flex-wrap gap-3 pt-1">
        <Button type="submit" pending={submitting}>
          {toolId ? "Save changes" : "Publish listing"}
        </Button>
        <ButtonLink href="/listings" variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}

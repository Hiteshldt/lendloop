"use client";

import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CircleAlert, ImagePlus, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { CATEGORIES, CATEGORY_LABELS, CONDITIONS, CONDITION_LABELS, LIMITS } from "@/convex/lib/domain";
import type { ToolCategory, ToolCondition } from "@/convex/lib/validators";
import { errorMessage } from "@/lib/errors";
import { prepareListingPhoto, uploadPhoto } from "@/lib/photo";
import { Button, ButtonLink } from "@/components/ui/button";
import { SelectField, TextArea, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/states";
import { ToolCard } from "./tool-card";
import { ToolVisual } from "./tool-visual";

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

/** The photo as the form sees it: unchanged, newly chosen, or removed. */
type PhotoState = { kind: "current"; url: string | null } | { kind: "new"; blob: Blob; url: string } | { kind: "removed" };

export function ToolForm({
  toolId,
  initial,
}: {
  toolId?: Id<"tools">;
  initial?: { name: string; category: ToolCategory; condition: ToolCondition; description: string; photoUrl: string | null };
}) {
  const router = useRouter();
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const generateUploadUrl = useMutation(api.photos.generateUploadUrl);
  const [values, setValues] = useState<Values>(
    initial
      ? { name: initial.name, category: initial.category, condition: initial.condition, description: initial.description }
      : { name: "", category: "", condition: "", description: "" },
  );
  const [photo, setPhoto] = useState<PhotoState>({ kind: "current", url: initial?.photoUrl ?? null });
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const photoHintId = useId();
  const errors = touched ? validate(values) : {};

  // Free the preview's object URL when it's replaced or the form unmounts.
  const previewUrl = photo.kind === "new" ? photo.url : null;
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const set = <K extends keyof Values>(key: K) =>
    (event: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: event.target.value }));

  const choosePhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    setPreparing(true);
    try {
      const blob = await prepareListingPhoto(file);
      setPhoto({ kind: "new", blob, url: URL.createObjectURL(blob) });
    } catch (error) {
      setPhotoError(errorMessage(error));
    } finally {
      setPreparing(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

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
      const photoId =
        photo.kind === "new"
          ? ((await uploadPhoto(await generateUploadUrl({}), photo.blob)) as Id<"_storage">)
          : photo.kind === "removed"
            ? null
            : undefined;
      if (toolId) {
        await update({ toolId, ...payload, photoId });
        toast.success("Listing updated");
      } else {
        await create({ ...payload, photoId: photoId ?? undefined });
        toast.success("Your tool is listed", { description: "Neighbors can now find it and ask to borrow it." });
      }
      router.push("/listings");
    } catch (error) {
      setServerError(errorMessage(error));
      setSubmitting(false);
    }
  };

  const shownPhoto = photo.kind === "removed" ? null : photo.url;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
      <form onSubmit={submit} noValidate className="space-y-6">
        {serverError && (
          <Notice tone="danger" icon={CircleAlert}>
            <span role="alert">{serverError}</span>
          </Notice>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            Photo <span className="font-normal text-ink-muted">(optional)</span>
          </legend>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <ToolVisual
              category={values.category || "household"}
              photoUrl={shownPhoto}
              className="aspect-[4/3] w-full shrink-0 rounded-xl sm:w-56"
            />
            <div className="space-y-3">
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                id={`${photoHintId}-file`}
                aria-describedby={photoHintId}
                onChange={(e) => choosePhoto(e.target.files?.[0])}
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" pending={preparing} onClick={() => fileInput.current?.click()}>
                  <ImagePlus aria-hidden className="size-4" />
                  {shownPhoto ? "Change photo" : "Add a photo"}
                </Button>
                {shownPhoto && (
                  <Button variant="ghost" onClick={() => setPhoto(initial?.photoUrl ? { kind: "removed" } : { kind: "current", url: null })}>
                    <Trash2 aria-hidden className="size-4" />
                    Remove
                  </Button>
                )}
              </div>
              <p id={photoHintId} className="text-[0.85rem] text-ink-muted">
                A clear photo of the tool itself. Location data is removed before upload.
              </p>
              {photoError && (
                <p role="alert" className="text-[0.85rem] font-semibold text-red-ink">
                  {photoError}
                </p>
              )}
            </div>
          </div>
        </fieldset>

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
          placeholder="What's included, anything borrowers should know, how to pick it up."
          hint={`No address or phone number, please · ${values.description.trim().length}/${LIMITS.toolDescription.max}`}
          error={errors.description}
        />
        <div className="flex flex-wrap gap-3 border-t border-line pt-6">
          <Button type="submit" pending={submitting}>
            {toolId ? "Save changes" : "Publish listing"}
          </Button>
          <ButtonLink href="/listings" variant="secondary">
            Cancel
          </ButtonLink>
        </div>
      </form>

      <aside aria-label="Preview" className="lg:sticky lg:top-24 lg:self-start">
        <p className="eyebrow mb-3 text-ink-muted">Preview in Browse</p>
        <ToolCard
          meta={`${values.category ? CATEGORY_LABELS[values.category] : "Category"} · ${values.condition ? CONDITION_LABELS[values.condition] : "Condition"}`}
          tool={{
            name: values.name.trim() || "Your tool",
            category: values.category || "household",
            condition: values.condition || "good",
            photoUrl: shownPhoto,
            owner: { name: "you", isTrustedLender: false },
            availability: { state: "available" },
          }}
        />
        <p className="mt-4 border-t border-line pt-4 text-[0.85rem] leading-relaxed text-ink-muted">
          Members see your first name and last initial, never your email.
        </p>
      </aside>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, CircleAlert, ImagePlus, LocateFixed, ShieldCheck, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { CATEGORIES, CATEGORY_LABELS, CONDITIONS, CONDITION_LABELS, LIMITS } from "@/convex/lib/domain";
import { roundCoordinate } from "@/convex/lib/location";
import type { ToolCategory, ToolCondition, ToolLocation } from "@/convex/lib/validators";
import { CategoryArt } from "@/components/brand/category-art";
import { cn } from "@/lib/cn";
import { errorMessage } from "@/lib/errors";
import { useMemberQuery } from "@/lib/hooks";
import { prepareListingPhoto, uploadPhoto } from "@/lib/photo";
import { Button, ButtonLink } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/field";
import { Notice, PageHeader } from "@/components/ui/states";
import { LocationPicker, type Point } from "@/components/maps";
import { ToolCard } from "./tool-card";
import handoffArt from "@/public/art/spots/handoff.webp";

type Values = {
  name: string;
  category: ToolCategory | "";
  condition: ToolCondition | "";
  area: string;
  point: Point | null;
  description: string;
};

function validate(values: Values) {
  const errors: Partial<Record<keyof Values, string>> = {};
  const name = values.name.trim();
  if (name.length < LIMITS.toolName.min) errors.name = "Give your tool a name, e.g. “Cordless drill”.";
  else if (name.length > LIMITS.toolName.max) errors.name = `Keep the name under ${LIMITS.toolName.max} characters.`;
  if (!values.category) errors.category = "Choose a category so people can find it.";
  if (!values.condition) errors.condition = "Let borrowers know what condition it's in.";
  const area = values.area.trim();
  if (area.length < LIMITS.areaName.min) errors.area = "Name your neighborhood, e.g. “Hawthorne”.";
  else if (area.length > LIMITS.areaName.max) errors.area = `Keep it under ${LIMITS.areaName.max} characters.`;
  if (!values.point) errors.point = "Click the map to show roughly where the tool can be picked up.";
  const description = values.description.trim();
  if (description.length < LIMITS.toolDescription.min) {
    errors.description = `Add a short description (at least ${LIMITS.toolDescription.min} characters).`;
  } else if (description.length > LIMITS.toolDescription.max) {
    errors.description = `Keep the description under ${LIMITS.toolDescription.max} characters.`;
  }
  return errors;
}

const CONDITION_HINTS: Record<ToolCondition, string> = {
  like_new: "Barely used, nothing missing",
  good: "Normal signs of use",
  fair: "Worn, but does the job",
  well_used: "Plenty of wear, still reliable",
};

/**
 * Fired once when a new listing goes live. canvas-confetti skips it for reduced
 * motion, and loads only then, so it stays out of the form's first download.
 */
function celebrate() {
  void import("canvas-confetti").then(({ default: confetti }) =>
    confetti({
      particleCount: 110,
      spread: 75,
      startVelocity: 38,
      origin: { y: 0.65 },
      colors: ["#3423a6", "#6a4fe0", "#b5c5ff", "#f6c445", "#8fbf6a", "#f4a28c"],
      disableForReducedMotion: true,
    }),
  );
}

/** One photo as the form sees it: already on the listing (kept by its ref), or chosen just now. */
type Photo = { key: string; kind: "current"; ref: string; url: string } | { key: string; kind: "new"; blob: Blob; url: string };

/** A numbered part of the form. */
function Section({ n, title, aside, children }: { n: number; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={`section-${n}`} className="card p-4 sm:p-5">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <h2 id={`section-${n}`} className="flex items-center gap-2 text-[1rem]">
          <span className="grid size-6 place-items-center rounded-full bg-navy-900 text-[0.75rem] font-bold text-white">{n}</span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Radio tiles share this look; the native radio is visually hidden but still takes focus and arrow keys. */
const choice =
  "relative flex cursor-pointer rounded-lg border bg-surface transition-colors " +
  "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-brand-700";
const chosen = "border-brand-700 bg-brand-50 ring-1 ring-brand-700";
const notChosen = "border-line hover:border-line-strong";

function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-[0.85rem] font-semibold text-red-ink">
      {children}
    </p>
  );
}

export function ToolForm({
  title,
  toolId,
  initial,
}: {
  title: string;
  toolId?: Id<"tools">;
  initial?: {
    name: string;
    category: ToolCategory;
    condition: ToolCondition;
    description: string;
    photos: { ref: string; url: string }[];
    location: ToolLocation | null;
  };
}) {
  const router = useRouter();
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const generateUploadUrl = useMutation(api.photos.generateUploadUrl);
  const rules = useMemberQuery(api.tools.postingRules);
  const maxPhotos = rules?.maxPhotos ?? LIMITS.maxPhotosPerListing;
  const manualReview = rules?.review === "manual";

  const [values, setValues] = useState<Values>(
    initial
      ? {
          name: initial.name,
          category: initial.category,
          condition: initial.condition,
          area: initial.location?.area ?? "",
          point: initial.location ? { lat: initial.location.lat, lng: initial.location.lng } : null,
          description: initial.description,
        }
      : { name: "", category: "", condition: "", area: "", point: null, description: "" },
  );
  const [photos, setPhotos] = useState<Photo[]>(
    () => initial?.photos.map((p) => ({ key: p.ref, kind: "current" as const, ref: p.ref, url: p.url })) ?? [],
  );
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const ids = useId();
  const errors = touched ? validate(values) : {};

  // Free the previews' object URLs when the form unmounts. (A removed photo frees its own.)
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const set = (key: "name" | "category" | "condition" | "area" | "description") => (event: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: event.target.value }));
  const setPoint = (point: Point) => setValues((v) => ({ ...v, point }));

  /** The browser's location, rounded straight away like a click on the map. */
  const locateMe = () => {
    if (!navigator.geolocation) {
      setLocateError("Your browser can't share a location. Click the map instead.");
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPoint({ lat: roundCoordinate(position.coords.latitude), lng: roundCoordinate(position.coords.longitude) });
        setLocating(false);
      },
      () => {
        setLocateError("We couldn't get your location. Click the map instead.");
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  };

  const addPhotos = async (files: FileList | null | undefined) => {
    const room = maxPhotos - photos.length;
    if (!files?.length || room <= 0) return;
    setPhotoError(null);
    setPreparing(true);
    const chosen = Array.from(files).slice(0, room);
    const added: Photo[] = [];
    try {
      for (const file of chosen) {
        const blob = await prepareListingPhoto(file);
        const url = URL.createObjectURL(blob);
        previews.current.add(url);
        added.push({ key: url, kind: "new", blob, url });
      }
      if (files.length > room) setPhotoError(`A listing can have up to ${maxPhotos} photos, so the extra ones were left out.`);
    } catch (error) {
      setPhotoError(errorMessage(error));
    } finally {
      setPhotos((current) => [...current, ...added].slice(0, maxPhotos));
      setPreparing(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const removePhoto = (key: string) => {
    setPhotos((current) => current.filter((p) => p.key !== key));
    if (previews.current.delete(key)) URL.revokeObjectURL(key);
  };
  const moveEarlier = (index: number) =>
    setPhotos((current) => {
      const next = [...current];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });

  const onDragOver = (event: DragEvent) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setDragging(true);
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    void addPhotos(event.dataTransfer.files);
  };

  /** Whether this edit changes what an admin would need to look at again. */
  const contentChanged =
    !initial ||
    values.name.trim() !== initial.name ||
    values.description.trim() !== initial.description ||
    values.category !== initial.category ||
    values.condition !== initial.condition ||
    photos.some((p) => p.kind === "new");
  const photosUnchanged =
    Boolean(initial) &&
    photos.length === initial!.photos.length &&
    photos.every((p, i) => p.kind === "current" && p.ref === initial!.photos[i]?.ref);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    setServerError(null);
    if (Object.keys(validate(values)).length > 0 || !values.category || !values.condition || !values.point) return;
    setSubmitting(true);
    const payload = {
      name: values.name,
      description: values.description,
      category: values.category,
      condition: values.condition,
      location: { area: values.area, ...values.point },
    };
    try {
      // New photos upload side by side; current ones are sent back by ref, in the order shown.
      const items = await Promise.all(
        photos.map(async (p) => (p.kind === "current" ? p.ref : await uploadPhoto(await generateUploadUrl({}), p.blob))),
      );
      if (toolId) {
        await update({ toolId, ...payload, photos: photosUnchanged ? undefined : items });
        if (manualReview && contentChanged) {
          toast.success("Changes saved", { description: "They'll show in Browse once an admin has had a look." });
        } else {
          toast.success("Listing updated");
        }
      } else {
        await create({ ...payload, photos: items });
        if (manualReview) {
          toast.success("Sent for review", { description: "An admin checks new listings before they appear in Browse." });
        } else {
          celebrate();
          toast.success("Your tool is listed", { description: "Neighbors can now find it and ask to borrow it." });
        }
      }
      router.push("/listings");
    } catch (error) {
      setServerError(errorMessage(error));
      setSubmitting(false);
    }
  };

  const descriptionLength = values.description.trim().length;
  const allErrors = validate(values);
  const checklist = [
    { label: "Name, category, condition", done: !allErrors.name && !allErrors.category && !allErrors.condition },
    { label: "Pickup area", done: !allErrors.area && !allErrors.point },
    { label: "Description", done: !allErrors.description },
  ];
  const doneCount = checklist.filter((item) => item.done).length;
  const canAddMore = photos.length < maxPhotos;

  return (
    <div>
      <PageHeader
        title={title}
        art={handoffArt}
        description={
          toolId
            ? manualReview
              ? "Changes to the words or photos are checked by an admin before they show."
              : "Changes show in Browse as soon as you save."
            : "Free to list, and you approve every request."
        }
      />

      <form
        onSubmit={submit}
        noValidate
        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-8 xl:grid-cols-[minmax(0,1fr)_22rem]"
      >
        {serverError && (
          <Notice tone="danger" icon={CircleAlert} className="lg:col-span-2">
            <span role="alert">{serverError}</span>
          </Notice>
        )}

        {/* The four parts fill the page: one column, then two from wide screens (1 and 2 on the left, 3 and 4 on the right). */}
        <div className="grid min-w-0 gap-4 xl:grid-cols-2 xl:items-start xl:gap-5">
          <div className="min-w-0 space-y-4 xl:space-y-5">
            <Section
              n={1}
              title="Photos"
              aside={
                <span className="text-[0.8rem] text-ink-muted">
                  Optional · {photos.length}/{maxPhotos}
                </span>
              }
            >
              <input
                ref={fileInput}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => addPhotos(e.target.files)}
              />
              <div onDragOver={onDragOver} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
                {photos.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    disabled={preparing}
                    aria-describedby={`${ids}-photo-hint`}
                    className={cn(
                      "flex w-full items-center gap-4 rounded-xl border-2 border-dashed px-4 py-4 text-left transition-colors",
                      dragging
                        ? "border-brand-700 bg-brand-50"
                        : "border-line-strong/60 bg-sunken hover:border-brand-700 hover:bg-brand-50",
                    )}
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-brand-700 ring-1 ring-line">
                      <ImagePlus aria-hidden className={cn("size-5", preparing && "animate-pulse")} />
                    </span>
                    <span>
                      <span className="block font-semibold">
                        {preparing ? "Preparing your photos…" : dragging ? "Drop them here" : `Add up to ${maxPhotos} photos`}
                      </span>
                      <span id={`${ids}-photo-hint`} className="block text-[0.85rem] text-ink-muted">
                        Drag them here or click. The first one is the cover.
                      </span>
                    </span>
                  </button>
                ) : (
                  <ul className={cn("grid grid-cols-3 gap-2 sm:grid-cols-5", dragging && "rounded-xl ring-2 ring-brand-700 ring-offset-4")}>
                    {photos.map((photo, index) => (
                      <li key={photo.key} className="group relative">
                        {/* eslint-disable-next-line @next/next/no-img-element -- a local preview or a storage URL */}
                        <img
                          src={photo.url}
                          alt={index === 0 ? "Photo 1, the cover" : `Photo ${index + 1}`}
                          className="aspect-[4/3] w-full rounded-lg object-cover ring-1 ring-line"
                        />
                        {index === 0 ? (
                          <span className="absolute bottom-1 left-1 rounded-full bg-navy-900/85 px-1.5 py-px text-[0.7rem] font-semibold text-white">
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => moveEarlier(index)}
                            aria-label={`Move photo ${index + 1} earlier`}
                            title={index === 1 ? "Make this the cover" : "Move earlier"}
                            className="absolute bottom-1 left-1 grid size-6 place-items-center rounded-full bg-white/95 text-ink shadow-sm ring-1 ring-line hover:text-brand-700"
                          >
                            <ArrowLeft aria-hidden className="size-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhoto(photo.key)}
                          aria-label={`Remove photo ${index + 1}`}
                          title="Remove"
                          className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-white/95 text-ink shadow-sm ring-1 ring-line hover:text-red-ink"
                        >
                          <X aria-hidden className="size-3.5" />
                        </button>
                      </li>
                    ))}
                    {canAddMore && (
                      <li>
                        <button
                          type="button"
                          onClick={() => fileInput.current?.click()}
                          disabled={preparing}
                          className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line-strong/60 bg-sunken text-[0.8rem] font-semibold text-brand-700 transition-colors hover:border-brand-700 hover:bg-brand-50"
                        >
                          <ImagePlus aria-hidden className={cn("size-4.5", preparing && "animate-pulse")} />
                          {preparing ? "Preparing…" : "Add"}
                        </button>
                      </li>
                    )}
                  </ul>
                )}
              </div>
              <p className="mt-2 text-[0.8rem] text-ink-muted">
                {photos.length === 0
                  ? "No photo? Members see the clay picture for its category."
                  : "Resized and compressed on your device. Location data is removed."}
              </p>
              {photoError && (
                <p role="alert" className="mt-1 text-[0.85rem] font-semibold text-red-ink">
                  {photoError}
                </p>
              )}
            </Section>

            <Section n={2} title="What is it?">
              <div className="space-y-4">
                <TextField
                  label="Tool name"
                  value={values.name}
                  onChange={set("name")}
                  maxLength={LIMITS.toolName.max}
                  placeholder="e.g. Cordless drill"
                  autoComplete="off"
                  error={errors.name}
                />
                <fieldset aria-describedby={errors.category ? `${ids}-category-error` : undefined}>
                  <legend className="mb-1.5 text-sm font-semibold">Category</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORIES.map((c) => (
                      <label
                        key={c}
                        className={cn(choice, "items-center gap-1.5 rounded-full p-0.5 pr-3", values.category === c ? chosen : notChosen)}
                      >
                        <input
                          type="radio"
                          name="category"
                          value={c}
                          checked={values.category === c}
                          onChange={set("category")}
                          className="sr-only"
                        />
                        <CategoryArt category={c} sizes="32px" className="size-7 shrink-0 rounded-full" imageClassName="p-[12%]" />
                        <span className="text-[0.84rem] font-semibold whitespace-nowrap">{CATEGORY_LABELS[c]}</span>
                      </label>
                    ))}
                  </div>
                  <FieldError id={`${ids}-category-error`}>{errors.category}</FieldError>
                </fieldset>
                <fieldset aria-describedby={errors.condition ? `${ids}-condition-error` : undefined}>
                  <legend className="mb-1.5 text-sm font-semibold">Condition</legend>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CONDITIONS.map((c) => (
                      <label key={c} className={cn(choice, "items-start gap-2.5 px-3 py-2", values.condition === c ? chosen : notChosen)}>
                        <input
                          type="radio"
                          name="condition"
                          value={c}
                          checked={values.condition === c}
                          onChange={set("condition")}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className={cn(
                            "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2",
                            values.condition === c ? "border-brand-700" : "border-line-strong",
                          )}
                        >
                          {values.condition === c && <span className="size-2 rounded-full bg-brand-700" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[0.9rem] leading-snug font-semibold">{CONDITION_LABELS[c]}</span>
                          <span className="block text-[0.8rem] leading-snug text-ink-muted">{CONDITION_HINTS[c]}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <FieldError id={`${ids}-condition-error`}>{errors.condition}</FieldError>
                </fieldset>
              </div>
            </Section>
          </div>
          <div className="min-w-0 space-y-4 xl:space-y-5">
            <Section
              n={3}
              title="Pickup area"
              aside={
                <Button variant="ghost" size="xs" pending={locating} onClick={locateMe} className="-my-1.5">
                  <LocateFixed aria-hidden className="size-4" />
                  Use my location
                </Button>
              }
            >
              <div className="space-y-3">
                <TextField
                  label="Neighborhood"
                  value={values.area}
                  onChange={set("area")}
                  maxLength={LIMITS.areaName.max}
                  placeholder="e.g. Hawthorne"
                  autoComplete="off"
                  hint="Shown on your listing. No street names or house numbers."
                  error={errors.area}
                />
                <div>
                  <p id={`${ids}-map-label`} className="sr-only">
                    Pickup area on the map
                  </p>
                  <div
                    role="group"
                    aria-labelledby={`${ids}-map-label`}
                    aria-describedby={`${ids}-map-hint`}
                    className={cn("isolate h-48 overflow-hidden rounded-lg border", errors.point ? "border-red-ink" : "border-line-strong")}
                  >
                    <LocationPicker value={values.point} onChange={setPoint} className="h-full w-full" />
                  </div>
                  <p id={`${ids}-map-hint`} className="mt-1.5 text-[0.8rem] text-ink-muted">
                    Click near you, or focus the map, pan with the arrow keys, and select its center. Only an approximate area is saved.
                  </p>
                  {(errors.point || locateError) && (
                    <p role="alert" className="mt-1 text-[0.85rem] font-semibold text-red-ink">
                      {errors.point ?? locateError}
                    </p>
                  )}
                </div>
              </div>
            </Section>

            <Section n={4} title="Describe it">
              <TextArea
                label="Short description"
                value={values.description}
                onChange={set("description")}
                maxLength={LIMITS.toolDescription.max}
                rows={3}
                placeholder="What's included (bits, blades, a charger), anything borrowers should know, when pickup suits you."
                hint={`No address or phone number, please · ${descriptionLength}/${LIMITS.toolDescription.max}`}
                error={errors.description}
              />
            </Section>
          </div>
        </div>

        {/* Preview, checklist and the publish button: beside the form on wide screens, below it otherwise. */}
        <aside aria-label="Preview and publish" className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <div>
            <p className="mb-2 text-sm font-semibold text-ink-muted">Preview in Browse</p>
            <ToolCard
              meta={values.category ? undefined : "Category"}
              tool={{
                name: values.name.trim() || "Your tool",
                category: values.category || "household",
                // Until a category is picked, the card shows a neutral placeholder rather than some category's picture.
                placeholder: !values.category,
                condition: values.condition || "good",
                photoUrl: photos[0]?.url ?? null,
                area: values.area.trim() || null,
                owner: { name: "You", isTrustedLender: false },
                availability: { state: "available" },
              }}
            />
          </div>

          <div className="card space-y-3 p-4">
            <div>
              <p className="flex items-baseline justify-between text-[0.9rem] font-semibold">
                {doneCount === checklist.length
                  ? toolId
                    ? "Ready to save"
                    : "Ready to publish"
                  : toolId
                    ? "Before you save"
                    : "Before you publish"}
                <span className="text-[0.8rem] font-normal text-ink-muted">
                  {doneCount}/{checklist.length}
                </span>
              </p>
              <ul className="mt-2 space-y-1.5">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2 text-[0.85rem]">
                    <span
                      className={cn(
                        "grid size-4.5 shrink-0 place-items-center rounded-full",
                        item.done ? "bg-green-ink text-white" : "ring-1 ring-line-strong/70",
                      )}
                    >
                      {item.done && <Check aria-hidden className="size-3" strokeWidth={3} />}
                    </span>
                    <span className={item.done ? "text-ink" : "text-ink-muted"}>
                      {item.label}
                      <span className="sr-only">{item.done ? " (done)" : " (to do)"}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {manualReview && contentChanged && (
              <p className="rounded-lg bg-amber-tint px-3 py-2 text-[0.8rem] leading-snug text-amber-ink">
                {toolId
                  ? "Saving these changes sends the listing back for an admin's review."
                  : "An admin checks new listings before they appear in Browse."}
              </p>
            )}

            <div className="flex gap-2">
              <Button type="submit" pending={submitting} className="flex-1">
                {toolId ? "Save changes" : manualReview ? "Send for review" : "Publish listing"}
              </Button>
              <ButtonLink href="/listings" variant="secondary">
                Cancel
              </ButtonLink>
            </div>

            <p className="flex items-start gap-2 border-t border-line pt-3 text-[0.8rem] leading-snug text-ink-muted">
              <ShieldCheck aria-hidden className="mt-px size-4 shrink-0 text-brand-700" />
              Members see your first name and last initial, never your email.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

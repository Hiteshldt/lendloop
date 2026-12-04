"use client";

import Image, { type StaticImageData } from "next/image";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Check, CircleAlert, ImagePlus, LocateFixed, RefreshCw, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { CATEGORIES, CATEGORY_LABELS, CONDITIONS, CONDITION_LABELS, LIMITS } from "@/convex/lib/domain";
import { roundCoordinate } from "@/convex/lib/location";
import type { ToolCategory, ToolCondition, ToolLocation } from "@/convex/lib/validators";
import { CategoryArt } from "@/components/brand/category-art";
import { cn } from "@/lib/cn";
import { errorMessage } from "@/lib/errors";
import { prepareListingPhoto, uploadPhoto } from "@/lib/photo";
import { Button, ButtonLink } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/states";
import { LocationPicker, type Point } from "@/components/maps";
import { ToolCard } from "./tool-card";
import handoffArt from "@/public/art/spots/handoff.webp";
import pickupArt from "@/public/art/spots/pickup.webp";
import shieldArt from "@/public/art/spots/shield.webp";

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

const TIPS = [
  "Photograph the tool itself, in daylight.",
  "Say what's included: blades, bits, a case, a charger.",
  "Mention when pickup suits you, not your address.",
];

/**
 * Fired once when a new listing goes live. canvas-confetti skips it for reduced
 * motion, and loads only then, so it stays out of the form's first download.
 */
function celebrate() {
  void import("canvas-confetti").then(({ default: confetti }) => confetti({
    particleCount: 110,
    spread: 75,
    startVelocity: 38,
    origin: { y: 0.65 },
    colors: ["#3423a6", "#6a4fe0", "#b5c5ff", "#f6c445", "#8fbf6a", "#f4a28c"],
    disableForReducedMotion: true,
  }));
}

/** The photo as the form sees it: unchanged, newly chosen, or removed. */
type PhotoState = { kind: "current"; url: string | null } | { kind: "new"; blob: Blob; url: string } | { kind: "removed" };

const STEP_NAMES = ["Photo", "What is it?", "Pickup area", "Describe it"];
const stepId = (n: number) => `step-${n}`;

/** A numbered card around one part of the form, with an optional clay picture beside its title. */
function Step({
  n,
  title,
  optional,
  art,
  children,
}: {
  n: number;
  title: string;
  optional?: boolean;
  art?: StaticImageData;
  children: ReactNode;
}) {
  return (
    <section id={stepId(n)} className="card scroll-mt-24 p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2.5 text-[1.05rem]">
          <span className="grid size-7 place-items-center rounded-full bg-navy-900 text-[0.8rem] font-bold text-white">{n}</span>
          {title}
          {optional && <span className="text-sm font-normal text-ink-muted">(optional)</span>}
        </h2>
        {art && <Image src={art} alt="" sizes="64px" className="-my-3 h-14 w-auto drop-shadow-[0_6px_6px_rgb(23_23_56/0.14)]" />}
      </div>
      {children}
    </section>
  );
}

/**
 * Wide screens: the steps down the left, ticked off as they're filled in, so
 * the space beside the form says how far along you are. Each one jumps to its
 * card.
 */
function StepProgress({ done }: { done: boolean[] }) {
  const required = done.slice(1);
  const count = required.filter(Boolean).length;
  return (
    <nav aria-label="Form steps" className="hidden xl:sticky xl:top-24 xl:block xl:self-start">
      <p className="text-[0.8125rem] font-semibold text-ink-muted">Your listing</p>
      <ol className="mt-3 space-y-1">
        {STEP_NAMES.map((name, i) => (
          <li key={name}>
            <a
              href={`#${stepId(i + 1)}`}
              className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-[0.92rem] font-semibold hover:bg-sunken"
            >
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full text-[0.8rem] font-bold transition-colors",
                  done[i] ? "bg-green-ink text-white" : "bg-surface text-ink ring-1 ring-line-strong/60",
                )}
              >
                {done[i] ? <Check aria-hidden className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className="min-w-0">
                {name}
                {i === 0 && <span className="block text-[0.75rem] font-normal text-ink-muted">Optional</span>}
                <span className="sr-only">{done[i] ? " (done)" : " (to do)"}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
      <div className="mt-4 px-2.5">
        <div className="h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-green-ink transition-[width] duration-300" style={{ width: `${(count / required.length) * 100}%` }} />
        </div>
        <p className="mt-1.5 text-[0.8rem] text-ink-muted">
          {count === required.length ? "Ready to publish" : `${count} of ${required.length} required steps done`}
        </p>
      </div>
    </nav>
  );
}

/** The page's title on a peach band, with the hand-off picture leaning in from the right. */
function FormBanner({ title, editing }: { title: string; editing: boolean }) {
  return (
    <div className="relative mb-6 overflow-hidden rounded-3xl bg-peach">
      <div className="relative z-10 p-6 sm:max-w-[62%] sm:p-8">
        <h1 className="text-[1.75rem] leading-tight sm:text-[2rem]">{title}</h1>
        <p className="mt-1.5 text-ink-muted">
          {editing ? "Changes show in Browse as soon as you save." : "Takes about a minute. It's free, and you approve every request."}
        </p>
        {/* On wide screens the step column beside the form takes over from these. */}
        <ol className="mt-4 flex flex-wrap gap-2 xl:hidden">
          {STEP_NAMES.map((name, i) => (
            <li key={name} className="inline-flex items-center gap-1.5 rounded-full bg-white/80 py-1 pr-3 pl-1 text-[0.8rem] font-semibold shadow-[0_1px_2px_rgb(23_23_56/0.06)]">
              <span className="grid size-5 place-items-center rounded-full bg-navy-900 text-[0.7rem] text-white">{i + 1}</span>
              {name}
            </li>
          ))}
        </ol>
      </div>
      <Image
        src={handoffArt}
        alt=""
        sizes="320px"
        preload
        className="pointer-events-none absolute right-4 -bottom-3 hidden h-[112%] w-auto sm:block lg:right-10"
      />
    </div>
  );
}

/** Radio tiles share this look; the native radio is visually hidden but still takes focus and arrow keys. */
const choice =
  "relative flex cursor-pointer rounded-xl border bg-surface transition-colors " +
  "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-brand-700";
const chosen = "border-brand-700 bg-brand-50 ring-1 ring-brand-700";
const notChosen = "border-line hover:border-line-strong";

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
    photoUrl: string | null;
    location: ToolLocation | null;
  };
}) {
  const router = useRouter();
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const generateUploadUrl = useMutation(api.photos.generateUploadUrl);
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
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<PhotoState>({ kind: "current", url: initial?.photoUrl ?? null });
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const ids = useId();
  const errors = touched ? validate(values) : {};

  // Free the preview's object URL when it's replaced or the form unmounts.
  const previewUrl = photo.kind === "new" ? photo.url : null;
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const set = (key: "name" | "category" | "condition" | "area" | "description") =>
    (event: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: event.target.value }));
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

  const onDragOver = (event: DragEvent) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setDragging(true);
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    void choosePhoto(event.dataTransfer.files[0]);
  };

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
        celebrate();
        toast.success("Your tool is listed", { description: "Neighbors can now find it and ask to borrow it." });
      }
      router.push("/listings");
    } catch (error) {
      setServerError(errorMessage(error));
      setSubmitting(false);
    }
  };

  const shownPhoto = photo.kind === "removed" ? null : photo.url;
  const removePhoto = () => setPhoto(initial?.photoUrl ? { kind: "removed" } : { kind: "current", url: null });
  const descriptionLength = values.description.trim().length;
  const allErrors = validate(values);
  const stepsDone = [
    Boolean(shownPhoto),
    !allErrors.name && !allErrors.category && !allErrors.condition,
    !allErrors.area && !allErrors.point,
    !allErrors.description,
  ];

  return (
    <div>
      <FormBanner title={title} editing={Boolean(toolId)} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[13rem_minmax(0,1fr)_21rem] xl:gap-10">
        <StepProgress done={stepsDone} />
        <form onSubmit={submit} noValidate className="space-y-5">
          {serverError && (
            <Notice tone="danger" icon={CircleAlert}>
              <span role="alert">{serverError}</span>
            </Notice>
          )}

          <Step n={1} title="Photo" optional>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => choosePhoto(e.target.files?.[0])}
            />
            <div onDragOver={onDragOver} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
              {shownPhoto ? (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local preview or a signed storage URL */}
                  <img
                    src={shownPhoto}
                    alt="Your listing photo"
                    className={cn(
                      "aspect-[4/3] w-full rounded-xl object-cover sm:w-72",
                      dragging && "ring-2 ring-brand-700 ring-offset-2",
                    )}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" pending={preparing} onClick={() => fileInput.current?.click()}>
                      <RefreshCw aria-hidden className="size-4" />
                      Change photo
                    </Button>
                    <Button variant="ghost" size="sm" onClick={removePhoto}>
                      <Trash2 aria-hidden className="size-4" />
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={preparing}
                  aria-describedby={`${ids}-photo-hint`}
                  className={cn(
                    "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
                    dragging ? "border-brand-700 bg-brand-50" : "border-line-strong/60 bg-sunken hover:border-brand-700 hover:bg-brand-50",
                  )}
                >
                  <span className="grid size-12 place-items-center rounded-full bg-surface text-brand-700 ring-1 ring-line">
                    <ImagePlus aria-hidden className={cn("size-5", preparing && "animate-pulse")} />
                  </span>
                  <span className="font-semibold">
                    {preparing ? (
                      "Preparing your photo…"
                    ) : dragging ? (
                      "Drop it here"
                    ) : (
                      <>
                        <span className="sm:hidden">Tap to add a photo</span>
                        <span className="hidden sm:inline">Drag a photo here, or click to choose one</span>
                      </>
                    )}
                  </span>
                  <span id={`${ids}-photo-hint`} className="text-[0.85rem] text-ink-muted">
                    JPEG, PNG or WebP. Location data is removed before upload.
                  </span>
                </button>
              )}
            </div>
            {!shownPhoto && (
              <p className="mt-2 text-[0.85rem] text-ink-muted">No photo? Members see the clay picture for its category instead.</p>
            )}
            {photoError && (
              <p role="alert" className="mt-2 text-[0.85rem] font-semibold text-red-ink">
                {photoError}
              </p>
            )}
          </Step>

          <Step n={2} title="What is it?">
            <div className="space-y-5">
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
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CATEGORIES.map((c) => (
                    <label key={c} className={cn(choice, "items-center gap-2 p-1.5 pr-2", values.category === c ? chosen : notChosen)}>
                      <input
                        type="radio"
                        name="category"
                        value={c}
                        checked={values.category === c}
                        onChange={set("category")}
                        className="sr-only"
                      />
                      <CategoryArt category={c} sizes="40px" className="size-10 rounded-lg" imageClassName="p-[10%]" />
                      <span className="text-[0.85rem] leading-tight font-semibold">{CATEGORY_LABELS[c]}</span>
                    </label>
                  ))}
                </div>
                {errors.category && (
                  <p id={`${ids}-category-error`} role="alert" className="mt-1.5 text-[0.85rem] font-semibold text-red-ink">
                    {errors.category}
                  </p>
                )}
              </fieldset>
              <fieldset aria-describedby={errors.condition ? `${ids}-condition-error` : undefined}>
                <legend className="mb-1.5 text-sm font-semibold">Condition</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {CONDITIONS.map((c) => (
                    <label
                      key={c}
                      className={cn(choice, "items-start gap-3 px-3.5 py-3", values.condition === c ? chosen : notChosen)}
                    >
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
                      <span>
                        <span className="block text-[0.95rem] font-semibold">{CONDITION_LABELS[c]}</span>
                        <span className="block text-[0.85rem] text-ink-muted">{CONDITION_HINTS[c]}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {errors.condition && (
                  <p id={`${ids}-condition-error`} role="alert" className="mt-1.5 text-[0.85rem] font-semibold text-red-ink">
                    {errors.condition}
                  </p>
                )}
              </fieldset>
            </div>
          </Step>

          <Step n={3} title="Where can it be picked up?" art={pickupArt}>
            <div className="space-y-4">
              <TextField
                label="Neighborhood"
                value={values.area}
                onChange={set("area")}
                maxLength={LIMITS.areaName.max}
                placeholder="e.g. Hawthorne"
                autoComplete="off"
                hint="Shown on your listing. No street names or house numbers, please."
                error={errors.area}
              />
              <div>
                <div className="mb-1.5 flex flex-wrap items-end justify-between gap-2">
                  <p id={`${ids}-map-label`} className="text-sm font-semibold">
                    Pickup area on the map
                  </p>
                  <Button variant="ghost" size="sm" pending={locating} onClick={locateMe}>
                    <LocateFixed aria-hidden className="size-4" />
                    Use my location
                  </Button>
                </div>
                <div
                  role="group"
                  aria-labelledby={`${ids}-map-label`}
                  aria-describedby={`${ids}-map-hint`}
                  className={cn(
                    "isolate h-64 overflow-hidden rounded-xl border sm:h-72",
                    errors.point ? "border-red-ink" : "border-line-strong",
                  )}
                >
                  <LocationPicker value={values.point} onChange={setPoint} className="h-full w-full" />
                </div>
                <p id={`${ids}-map-hint`} className="mt-1.5 text-[0.85rem] text-ink-muted">
                  Click near you. We keep only a spot rounded to about a kilometer, so members see the area, never your address.
                </p>
                {(errors.point || locateError) && (
                  <p role="alert" className="mt-1 text-[0.85rem] font-semibold text-red-ink">
                    {errors.point ?? locateError}
                  </p>
                )}
              </div>
            </div>
          </Step>

          <Step n={4} title="Describe it">
            <TextArea
              label="Short description"
              value={values.description}
              onChange={set("description")}
              maxLength={LIMITS.toolDescription.max}
              rows={4}
              placeholder="What's included, anything borrowers should know, when pickup suits you."
              hint={`No address or phone number, please · ${descriptionLength}/${LIMITS.toolDescription.max}`}
              error={errors.description}
            />
          </Step>

          <div className="flex flex-wrap gap-3 pt-1">
            <Button type="submit" pending={submitting}>
              {toolId ? "Save changes" : "Publish listing"}
            </Button>
            <ButtonLink href="/listings" variant="secondary">
              Cancel
            </ButtonLink>
          </div>
        </form>

        <aside aria-label="Preview" className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div>
            <p className="eyebrow mb-2.5 text-ink-muted">Preview in Browse</p>
            <ToolCard
              meta={`${values.category ? CATEGORY_LABELS[values.category] : "Category"} · ${values.condition ? CONDITION_LABELS[values.condition] : "Condition"}`}
              tool={{
                name: values.name.trim() || "Your tool",
                category: values.category || "household",
                // Until a category is picked, the card shows a neutral placeholder rather than some category's picture.
                placeholder: !values.category,
                condition: values.condition || "good",
                photoUrl: shownPhoto,
                area: values.area.trim() || null,
                owner: { name: "You", isTrustedLender: false },
                availability: { state: "available" },
              }}
            />
          </div>
          <div className="rounded-2xl bg-peach p-4">
            <p className="font-semibold">Listings that get borrowed</p>
            <ul className="mt-2 space-y-1.5 text-[0.85rem] text-ink-muted">
              {TIPS.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span aria-hidden className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-brand-700" />
                  {tip}
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-center gap-3 border-t border-navy-900/10 pt-3 text-[0.85rem] text-ink-muted">
              <Image src={shieldArt} alt="" sizes="40px" className="h-10 w-auto shrink-0" />
              Members see your first name and last initial, never your email.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

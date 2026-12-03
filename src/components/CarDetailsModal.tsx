import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { CarDetails, CarSpecification, CarType } from "./carTypes";
import { siteUrl } from "../utils/siteUrl";

interface Props {
  car: CarType;
  details: CarDetails | null;
  detailsStatus: "idle" | "loading" | "ready" | "error";
  images: string[];
  imageIndex: number;
  onImageChange: Dispatch<SetStateAction<number>>;
  onClose: () => void;
  onRetry: () => void;
  transmission: string;
}

export default function CarDetailsModal({
  car, details, detailsStatus, images, imageIndex, onImageChange, onClose, onRetry, transmission,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const modalImages = images.length ? images : [siteUrl("logo.png")];
  const fallbackSpecifications: CarSpecification[] = [
    { label: "Modellår", value: car.year?.toString() ?? "" },
    { label: "Kilometerstand", value: car.km },
    { label: "Girkasse", value: transmission },
    { label: "Drivstoff", value: car.fuel },
  ].filter(({ value }) => value !== "" && value !== "Ikke oppgitt");
  const specifications = details?.specifications?.length ? details.specifications : fallbackSpecifications;

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowRight" && modalImages.length > 1) {
        event.preventDefault();
        onImageChange((index) => (index + 1) % modalImages.length);
      } else if (event.key === "ArrowLeft" && modalImages.length > 1) {
        event.preventDefault();
        onImageChange((index) => (index + modalImages.length - 1) % modalImages.length);
      } else if (event.key === "Tab" && dialogRef.current) {
        // Keep keyboard focus inside the popup until it is closed.
        const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
        )).filter((element) => element.getClientRects().length > 0);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        } else if (!dialogRef.current.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalImages.length, onClose, onImageChange]);

  const previous = () => onImageChange((index) => (index + modalImages.length - 1) % modalImages.length);
  const next = () => onImageChange((index) => (index + 1) % modalImages.length);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-sm sm:p-7"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`car-dialog-title-${car.id}`}
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900 text-white shadow-2xl sm:max-h-[calc(100dvh-3.5rem)]"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-7">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-cyan-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">Til salgs</span>
              <h2 id={`car-dialog-title-${car.id}`} className="text-xl font-bold sm:text-2xl">{car.name}</h2>
            </div>
            {details?.modelSpec && <p className="mt-1 text-sm text-slate-300">{details.modelSpec}</p>}
            <p className="mt-2 font-bold text-cyan-300">{car.price}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Lukk bildetaljer"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto">
          <div className="relative flex h-[36vh] min-h-[220px] max-h-[620px] items-center justify-center bg-slate-950 sm:h-[58vh]">
            <img
              src={modalImages[imageIndex] ?? modalImages[0]}
              alt={`${car.name} – bilde ${imageIndex + 1} av ${modalImages.length}`}
              className="h-full w-full object-contain"
            />
            {modalImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={previous}
                  aria-label="Forrige bilde"
                  className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-950/75 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-cyan-400 sm:left-4"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Neste bilde"
                  className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-950/75 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-cyan-400 sm:right-4"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
          <div className="py-2 text-center text-sm text-slate-300" aria-live="polite">
            ({imageIndex + 1}/{modalImages.length})
          </div>

          <div className="px-4 pb-8 pt-4 sm:px-7">
            {detailsStatus === "loading" && (
              <p className="mb-5 text-sm text-slate-300" role="status">Henter bilder og spesifikasjoner fra FINN.no…</p>
            )}
            {detailsStatus === "error" && (
              <div className="mb-5 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200" role="alert">
                Kunne ikke hente flere detaljer akkurat nå. Du kan se hele annonsen på FINN.no.
                <button type="button" onClick={onRetry} className="ml-2 font-semibold underline">Prøv igjen</button>
              </div>
            )}

            <h3 className="text-lg font-bold">Spesifikasjoner</h3>
            <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {specifications.map(({ label, value }) => (
                <div key={label} className="min-w-0 border-b border-white/10 pb-3">
                  <dt className="text-xs text-slate-400">{label}</dt>
                  <dd className="mt-1 break-words font-semibold text-white">{value}</dd>
                </div>
              ))}
            </dl>
            {details?.equipment && details.equipment.length > 0 && (
              <section className="mt-7" aria-label="Utstyr">
                <h3 className="text-lg font-bold">Utstyr</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {details.equipment.map((item) => (
                    <li key={item} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-200">{item}</li>
                  ))}
                </ul>
              </section>
            )}
            {details?.description && (
              <details className="mt-7 rounded-xl border border-white/10 bg-white/5 p-4">
                <summary className="cursor-pointer font-semibold">Beskrivelse fra annonsen</summary>
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-300">{details.description}</p>
              </details>
            )}
            <a
              href={car.link || "#kontakt"}
              target={car.link ? "_blank" : undefined}
              rel={car.link ? "noopener noreferrer" : undefined}
              onClick={car.link ? undefined : onClose}
              className="mt-7 inline-flex items-center justify-center rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-white"
            >
              {car.link ? "Se hele annonsen på FINN.no" : "Kontakt oss om bilen"}
            </a>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

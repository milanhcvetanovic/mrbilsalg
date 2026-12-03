import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CarDetailsModal from "./CarDetailsModal";
import type { CarDetails, CarType } from "./carTypes";
import { siteUrl } from "../utils/siteUrl";

export default function CarCard({ car }: { car: CarType }) {
  const cardRef = useRef<HTMLElement>(null);
  const detailsRequest = useRef<AbortController | null>(null);
  const detailsCache = useRef<CarDetails | null>(null);
  const [imgIndex, setImgIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<string[]>(
    () => car.images?.length ? car.images : car.image ? [car.image] : []
  );
  const [transmission, setTransmission] = useState(car.transmission);
  const [details, setDetails] = useState<CarDetails | null>(null);
  const [detailsStatus, setDetailsStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [modalOpen, setModalOpen] = useState(false);
  const images = loadedImages.length ? loadedImages : [siteUrl("logo.png")];
  const closeModal = useCallback(() => setModalOpen(false), []);

  useEffect(() => () => detailsRequest.current?.abort(), []);

  // FINN's search feed omits Girkasse. Request just this label as each card
  // nears the viewport, without downloading 40 photos for every visible ad.
  useEffect(() => {
    if (!car.hasGallery || car.transmission !== "Ikke oppgitt") return;
    const controller = new AbortController();
    let requested = false;
    const loadSummary = async () => {
      if (requested) return;
      requested = true;
      const url = new URL(siteUrl("api/cars.php"));
      url.searchParams.set("id", String(car.id));
      url.searchParams.set("summary", "1");
      try {
        const response = await fetch(url.toString(), { signal: controller.signal });
        if (!response.ok) return;
        const data: { transmission?: unknown } = await response.json();
        if (!controller.signal.aborted && typeof data.transmission === "string" && data.transmission) {
          setTransmission(data.transmission);
        }
      } catch {
        // The listing stays usable even if the supplementary field is unavailable.
      }
    };
    if (!cardRef.current || !("IntersectionObserver" in window)) {
      void loadSummary();
      return () => controller.abort();
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        void loadSummary();
      }
    }, { rootMargin: "200px" });
    observer.observe(cardRef.current);
    return () => { observer.disconnect(); controller.abort(); };
  }, [car.id, car.hasGallery, car.transmission]);

  const loadDetails = async () => {
    if (!car.hasGallery || detailsCache.current || detailsRequest.current) return;
    const controller = new AbortController();
    detailsRequest.current = controller;
    setDetailsStatus("loading");
    try {
      const url = new URL(siteUrl("api/cars.php"));
      url.searchParams.set("id", String(car.id));
      const response = await fetch(url.toString(), { signal: controller.signal });
      if (!response.ok) throw new Error(`FINN details HTTP ${response.status}`);
      const data: Partial<CarDetails> = await response.json();
      if (!Array.isArray(data.images)) throw new Error("Ugyldig bildegalleri");
      const photos = data.images.filter((image): image is string =>
        typeof image === "string" && image.startsWith("https://")
      );
      const loaded: CarDetails = {
        images: photos,
        transmission: typeof data.transmission === "string" ? data.transmission : "",
        modelSpec: typeof data.modelSpec === "string" ? data.modelSpec : "",
        specifications: Array.isArray(data.specifications)
          ? data.specifications.filter((item) => item && typeof item.label === "string" && typeof item.value === "string")
          : [],
        equipment: Array.isArray(data.equipment)
          ? data.equipment.filter((item): item is string => typeof item === "string")
          : [],
        description: typeof data.description === "string" ? data.description : "",
      };
      if (controller.signal.aborted) return;
      detailsCache.current = loaded;
      setDetails(loaded);
      if (photos.length) setLoadedImages(photos);
      if (loaded.transmission) setTransmission(loaded.transmission);
      setImgIndex(0);
      setDetailsStatus("ready");
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error("FINN details error:", error);
        setDetailsStatus("error");
      }
    } finally {
      if (detailsRequest.current === controller) detailsRequest.current = null;
    }
  };

  const handlePrev = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setImgIndex((index) => (index + images.length - 1) % images.length);
  };
  const handleNext = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setImgIndex((index) => (index + 1) % images.length);
  };
  const openDetails = () => {
    setModalOpen(true);
    void loadDetails();
  };

  return (
    <article
      ref={cardRef}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/5 bg-slate-950 transition hover:-translate-y-1 hover:border-cyan-500/30 hover:shadow-xl hover:shadow-cyan-500/10"
    >
      <div className="group/image relative h-60 w-full overflow-hidden bg-slate-900 sm:h-64">
        <img
          src={images[imgIndex] ?? images[0]}
          alt={`${car.name} – bilde ${imgIndex + 1}`}
          loading="lazy"
          className="h-full w-full object-contain"
        />
        {car.hasGallery && !details && (
          <button
            type="button"
            onClick={() => void loadDetails()}
            disabled={detailsStatus === "loading"}
            className="absolute right-3 top-3 z-10 rounded-full border border-white/15 bg-slate-950/85 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            {detailsStatus === "loading" ? "Henter bilder…" : detailsStatus === "error" ? "Prøv bilder igjen" : "Vis flere bilder"}
          </button>
        )}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label={`Forrige bilde av ${car.name}`}
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-slate-950/75 text-white opacity-100 transition hover:bg-slate-950 focus-visible:outline-2 focus-visible:outline-cyan-400 sm:opacity-0 sm:group-hover/image:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={`Neste bilde av ${car.name}`}
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-slate-950/75 text-white opacity-100 transition hover:bg-slate-950 focus-visible:outline-2 focus-visible:outline-cyan-400 sm:opacity-0 sm:group-hover/image:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* The photo counter sits below the image and never obscures the car. */}
      <div className="flex h-8 items-center justify-center text-xs text-slate-400" aria-live="polite">
        {images.length > 1 ? `(${imgIndex + 1}/${images.length})` : null}
      </div>

      <div className="flex flex-grow flex-col justify-between px-5 pb-5 pt-1 sm:px-6 sm:pb-6">
        <div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 max-[360px]:grid-cols-[auto_minmax(0,1fr)]">
            <span className="whitespace-nowrap rounded-full bg-cyan-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">Til salgs</span>
            <h3 className="truncate text-base font-bold text-white group-hover:text-cyan-400 sm:text-lg" title={car.name}>{car.name}</h3>
            <span className="whitespace-nowrap text-right text-sm font-extrabold text-cyan-300 max-[360px]:col-span-2 max-[360px]:justify-self-end">{car.price}</span>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-2.5 text-sm">
            {[
              { label: "Modellår", value: car.year?.toString() ?? "Ikke oppgitt" },
              { label: "Kilometerstand", value: car.km },
              { label: "Girkasse", value: transmission },
              { label: "Drivstoff", value: car.fuel },
            ].map(({ label, value }) => (
              <div key={label} className="min-w-0 rounded-xl border border-white/5 bg-white/5 px-3 py-2.5 max-[360px]:px-2">
                <dt className="text-xs text-slate-400 max-[360px]:text-[11px]">{label}</dt>
                <dd className="mt-1 truncate font-bold text-slate-100 max-[360px]:text-[13px]" title={value}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-6 flex items-center justify-between gap-2 border-t border-white/5 pt-4">
          <button
            type="button"
            onClick={openDetails}
            className="text-sm font-semibold text-cyan-300 transition hover:text-cyan-200 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            Se detaljer
          </button>
          <a
            href={car.link || "#kontakt"}
            target={car.link ? "_blank" : undefined}
            rel={car.link ? "noopener noreferrer" : undefined}
            className="inline-flex items-center gap-1 text-sm font-semibold text-cyan-400 transition hover:gap-2 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            Se annonse <ChevronRight className="h-4 w-4" />
          </a>
        </div>
      </div>
      {modalOpen && (
        <CarDetailsModal
          car={car}
          details={details}
          detailsStatus={detailsStatus}
          images={images}
          imageIndex={imgIndex}
          onImageChange={setImgIndex}
          onClose={closeModal}
          onRetry={() => void loadDetails()}
          transmission={transmission}
        />
      )}
    </article>
  );
}

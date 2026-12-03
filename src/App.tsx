import { useState, useEffect } from "react";
import {
  Car,
  ShieldCheck,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Menu,
  X,
  ChevronRight,
  ChevronLeft,
  Loader2,
  ArrowRight,
  Handshake,
  Wallet,
  Settings,
  FileCheck,
  Users,
  Award,
  Clock,
  MessageCircle,
} from "lucide-react";

// Resolve assets and the PHP endpoint relative to this page, whether it is
// served from /test/ or from the root of the domain.
const siteUrl = (path: string) => new URL(path, document.baseURI).toString();

// ============================
// DATA
// ============================
const cars = [
  {
    id: 1,
    name: "Volkswagen Tiguan 2.0 TDI",
    year: 2019,
    km: "92 000 km",
    transmission: "Automat",
    fuel: "Diesel",
    price: "249 000 kr",
    image: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    id: 2,
    name: "BMW 320i M-Sport",
    year: 2020,
    km: "78 500 km",
    transmission: "Automat",
    fuel: "Bensin",
    price: "319 000 kr",
    image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    id: 3,
    name: "Audi Q5 40 TDI Quattro",
    year: 2021,
    km: "65 000 km",
    transmission: "Automat",
    fuel: "Diesel",
    price: "399 000 kr",
    image: "https://images.unsplash.com/photo-1606664922998-f180063ea7d2?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1606664922998-f180063ea7d2?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    id: 4,
    name: "Toyota RAV4 Hybrid",
    year: 2022,
    km: "42 000 km",
    transmission: "Automat",
    fuel: "Hybrid",
    price: "359 000 kr",
    image: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1621007947382-cc34aa864ee3?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    id: 5,
    name: "Volvo XC60 D4 Momentum",
    year: 2020,
    km: "88 000 km",
    transmission: "Automat",
    fuel: "Diesel",
    price: "289 000 kr",
    image: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1514316454349-750a7fd3da3a?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    id: 6,
    name: "Mercedes-Benz C220d AMG",
    year: 2021,
    km: "54 000 km",
    transmission: "Automat",
    fuel: "Diesel",
    price: "379 000 kr",
    image: "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1502161250241-479fc1f2db40?auto=format&fit=crop&w=1200&q=80"
    ]
  },
];



// ============================
// LOGO COMPONENT
// ============================
function Logo() {
  return (
    <div className="flex items-center gap-3">
      <img src={siteUrl("logo.png")} alt="MR BILSALG AS Logo" className="h-11 sm:h-13 w-auto object-contain" />
      <div className="flex flex-col text-left">
        <span className="text-base sm:text-lg font-black tracking-tight text-white leading-none">MR BILSALG AS</span>
        <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider mt-1">KJØP • SALG • INNBYTE</span>
      </div>
    </div>
  );
}

// ============================
// NAVBAR
// ============================
function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { label: "Om oss", href: "#om-oss" },
    { label: "Våre biler", href: "#biler" },
    { label: "Tjenester", href: "#tjenester" },
    { label: "Kontakt", href: "#kontakt" },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-slate-950/90 backdrop-blur-md border-b border-white/5"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <a href="#topp" className="shrink-0">
          <Logo />
        </a>

        <nav className="hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-slate-300 transition hover:text-cyan-400"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <a
          href="tel:+4746261942"
          className="hidden items-center gap-2 rounded-full bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:bg-cyan-400 lg:inline-flex"
        >
          <Phone className="h-4 w-4" />
          462 61 942
        </a>

        <button
          onClick={() => setOpen(!open)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white lg:hidden"
          aria-label="Meny"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-white/5 bg-slate-950/95 backdrop-blur-md lg:hidden">
          <div className="mx-auto max-w-7xl space-y-1 px-6 py-4">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-base font-medium text-slate-200 hover:bg-white/5 hover:text-cyan-400"
              >
                {l.label}
              </a>
            ))}
            <a
              href="tel:+4746261942"
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950"
            >
              <Phone className="h-4 w-4" />
              Ring oss: 462 61 942
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

// ============================
// HERO
// ============================
function Hero() {
  return (
    <section
      id="topp"
      className="relative overflow-hidden bg-slate-950 pt-28 pb-24 sm:pt-32 sm:pb-32"
    >
      {/* Background gradient / grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(34,211,238,0.15),_transparent_50%)]" />
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="absolute -top-20 right-0 h-96 w-96 rounded-full bg-cyan-500/5 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-2">
        {/* Text */}
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Trygg bilhandel siden dag ett
          </div>

          <h1 className="mt-6 text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Trygghet og tillit med{" "}
            <span className="bg-gradient-to-r from-cyan-400 to-sky-300 bg-clip-text text-transparent">
              hvert bilkjøp
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
            Hos oss vil du møte en profesjonell bilforhandler som legger stor
            vekt på kvalitet, åpenhet og pålitelighet. Vi gjør bilkjøpet
            trygt og enkelt - slik at du som kunde føler deg ivaretatt gjennom
            hele prosessen.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#biler"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-500 px-7 py-3.5 text-base font-semibold text-slate-950 shadow-xl shadow-cyan-500/25 transition hover:bg-cyan-400"
            >
              Se våre biler
              <ArrowRight className="h-5 w-5" />
            </a>
            <a
              href="#kontakt"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-base font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
            >
              Kontakt oss
            </a>
          </div>

          {/* Trust badges */}
          <div className="mt-12 grid max-w-lg grid-cols-3 gap-4">
            {[
              { label: "EU-godkjent", icon: <FileCheck className="h-5 w-5" /> },
              { label: "Fri for heftelser", icon: <ShieldCheck className="h-5 w-5" /> },
              { label: "Ferdig registrert", icon: <CheckCircle2 className="h-5 w-5" /> },
            ].map((b) => (
              <div key={b.label} className="flex items-center gap-2 text-sm text-slate-300">
                <span className="text-cyan-400">{b.icon}</span>
                <span className="leading-tight">{b.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Image / Glowing Logo Showcase */}
        <div className="flex items-center justify-center relative">
          <div className="absolute -inset-1 rounded-full bg-cyan-500/20 opacity-30 blur-3xl animate-pulse"></div>
          <div className="relative flex flex-col items-center justify-center p-8 bg-slate-900/40 border border-white/5 rounded-[2.5rem] shadow-2xl backdrop-blur-md w-full max-w-md h-[400px] lg:h-[480px]">
            <img
              src={siteUrl("logo.png")}
              alt="MR BILSALG AS - Logo Showcase"
              className="logo-alive max-w-[240px] sm:max-w-[280px] h-auto object-contain"
            />
          </div>

          {/* Floating card 1 */}
          <div className="absolute -bottom-6 -left-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/90 p-4 shadow-xl backdrop-blur">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Kundetilfredshet</div>
              <div className="text-lg font-bold text-white">5,0 / 5,0 ★</div>
            </div>
          </div>

          {/* Floating card 2 */}
          <div className="absolute -top-6 -right-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/90 p-4 shadow-xl backdrop-blur">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Fornøyde kunder</div>
              <div className="text-lg font-bold text-white">100%</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================
// ABOUT
// ============================
function About() {
  const features = [
    {
      title: "Kvalitet før kvantum",
      text: "Vi går nøye gjennom hver enkelt bil før den legges ut for salg. Du skal få trygghet fra første testkjøring.",
      icon: <Settings className="h-6 w-6" />,
    },
    {
      title: "Ærlighet & åpenhet",
      text: "Ingen skjulte kostnader, ingen overtalelsestriks. Vi forteller hele historien - også det som kanskje ikke er så pent.",
      icon: <Handshake className="h-6 w-6" />,
    },
    {
      title: "Profesjonell oppfølging",
      text: "Tillit bygges over tid. Derfor står vi klar også etter at du har kjøpt bilen og kjørt den hjem.",
      icon: <MessageCircle className="h-6 w-6" />,
    },
  ];

  return (
    <section id="om-oss" className="relative bg-slate-950 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-16 lg:grid-cols-2 lg:items-center">
          {/* Left - image collage */}
          <div className="relative">
            <div className="grid grid-cols-2 gap-4">
              <img
                src="https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=800&q=80"
                alt="Bilverksted"
                className="h-72 w-full rounded-3xl object-cover ring-1 ring-white/10"
              />
              <img
                src="https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80"
                alt="Nøkkeloverdragelse"
                className="mt-12 h-72 w-full rounded-3xl object-cover ring-1 ring-white/10"
              />
            </div>
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 rounded-2xl border border-cyan-500/30 bg-slate-900 px-6 py-4 shadow-xl">
              <div className="flex items-center gap-3">
                <Clock className="h-6 w-6 text-cyan-400" />
                <div>
                  <div className="text-xs uppercase tracking-wider text-slate-400">
                    Rask & effektiv prosess
                  </div>
                  <div className="font-bold text-white">Ofte ferdig på samme dag</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right - text */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              Om MR Bilsalg AS
            </div>
            <h2 className="mt-5 text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
              Vi mener at bilkjøp skal være{" "}
              <span className="text-cyan-400">trygt, enkelt og ærlig</span>
            </h2>
            <p className="mt-5 leading-relaxed text-slate-300">
              Hos oss vil du møte en profesjonell bilforhandler som legger stor
              vekt på kvalitet, åpenhet og pålitelighet. Vi vil gjøre bilkjøpet
              så trygt og enkelt som mulig, slik at du som kunde føler deg
              ivaretatt gjennom hele prosessen.
            </p>
            <p className="mt-4 leading-relaxed text-slate-300">
              Vi mener at tillit bygges gjennom ærlighet, god kommunikasjon og
              seriøs oppfølging. Derfor jobber vi alltid med å levere biler og
              tjenester som våre kunder kan stole på. Når du velger oss, velger
              du et firma som setter profesjonalitet og kundetilfredshet først.
            </p>

            <div className="mt-10 space-y-5">
              {features.map((f) => (
                <div key={f.title} className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20">
                    {f.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{f.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">
                      {f.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================
// CAR CARD SUBCOMPONENT
// ============================
interface CarType {
  id: number | string;
  name: string;
  year: number | null;
  km: string;
  transmission: string;
  fuel: string;
  price: string;
  image: string;
  images?: string[];
  hasGallery?: boolean;
  link?: string;
}

function CarCard({ car }: { car: CarType }) {
  const [imgIndex, setImgIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<string[]>(
    () => car.images?.length ? car.images : car.image ? [car.image] : []
  );
  const [transmission, setTransmission] = useState(car.transmission);
  const [galleryState, setGalleryState] = useState<"initial" | "loading" | "ready" | "error">("initial");
  const images = loadedImages.length ? loadedImages : [siteUrl("logo.png")];

  // The search feed includes only a preview. Fetch all images for a specific
  // car when requested, rather than fetching every ad's gallery on page load.
  const loadGallery = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (galleryState === "loading" || galleryState === "ready") return;
    setGalleryState("loading");
    try {
      const url = new URL(siteUrl("api/cars.php"));
      url.searchParams.set("id", String(car.id));
      const response = await fetch(url.toString());
      if (!response.ok) throw new Error(`FINN gallery HTTP ${response.status}`);
      const data: { images?: unknown; transmission?: unknown } = await response.json();
      if (!Array.isArray(data.images)) throw new Error("Ugyldig bildegalleri");
      const newImages = data.images.filter(
        (image): image is string => typeof image === "string" && image.startsWith("https://")
      );
      if (newImages.length) setLoadedImages(newImages);
      if (typeof data.transmission === "string" && data.transmission) {
        setTransmission(data.transmission);
      }
      setImgIndex(0);
      setGalleryState("ready");
    } catch (error) {
      console.error("FINN gallery error:", error);
      setGalleryState("error");
    }
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <article
      className="group overflow-hidden rounded-3xl border border-white/5 bg-slate-950 transition hover:-translate-y-1 hover:border-cyan-500/30 hover:shadow-xl hover:shadow-cyan-500/10 flex flex-col h-full"
    >
      {/* Image Gallery Container */}
      <div className="relative overflow-hidden h-56 w-full group/image">
        <img
          src={images[imgIndex]}
          alt={`${car.name} - bilde ${imgIndex + 1}`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />

        {/* The search feed contains one thumbnail; request the full gallery on demand. */}
        {car.hasGallery && galleryState !== "ready" && (
          <button
            type="button"
            onClick={loadGallery}
            disabled={galleryState === "loading"}
            className="absolute right-3 top-3 z-10 rounded-full border border-white/15 bg-slate-950/85 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-70"
          >
            {galleryState === "loading" ? "Henter bilder…" : galleryState === "error" ? "Prøv bilder igjen" : "Vis flere bilder"}
          </button>
        )}

        {/* Navigation Arrows (only if multiple images exist) */}
        {images.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/70 border border-white/10 text-white opacity-100 hover:bg-slate-950 transition duration-300 sm:opacity-0 sm:group-hover/image:opacity-100 focus-visible:opacity-100"
              aria-label="Forrige bilde"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={handleNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/70 border border-white/10 text-white opacity-100 hover:bg-slate-950 transition duration-300 sm:opacity-0 sm:group-hover/image:opacity-100 focus-visible:opacity-100"
              aria-label="Neste bilde"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Status Tag */}
        <div className="absolute top-4 left-4 rounded-full bg-cyan-500 px-3 py-1 text-xs font-bold text-slate-950">
          Til salgs
        </div>

        {/* Price Tag */}
        <div className="absolute bottom-4 right-4 rounded-xl bg-slate-950/80 px-3 py-1.5 text-sm font-bold text-white backdrop-blur border border-white/10">
          {car.price}
        </div>

        {/* Many FINN ads have 30–40 photos; don't draw 40 dots over the car. */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 bg-slate-950/70 px-2.5 py-1 rounded-full backdrop-blur-sm border border-white/5">
            {images.length <= 8 ? images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Vis bilde ${idx + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setImgIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === imgIndex ? "w-4 bg-cyan-400" : "w-1.5 bg-white/40 hover:bg-white/60"
                }`}
              />
            )) : (
              <span className="px-1 text-xs text-white">{imgIndex + 1} / {images.length} bilder</span>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6 flex flex-col flex-grow justify-between">
        <div>
          <h3 className="text-lg font-bold text-white line-clamp-1 group-hover:text-cyan-400 transition duration-300">{car.name}</h3>
          
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            {[
              { key: "year", label: car.year ? `${car.year} modell` : "Årsmodell ikke oppgitt" },
              { key: "km", label: car.km },
              { key: "transmission", label: transmission },
              { key: "fuel", label: car.fuel },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-slate-300 border border-white/5"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />
                <span className="truncate">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between pt-4 border-t border-white/5">
          <span className="text-xs text-slate-500">
            {images.length > 1 ? `${images.length} bilder` : car.hasGallery && galleryState !== "ready" ? "Flere bilder tilgjengelig" : "1 bilde"}
          </span>
          <a
            href={car.link || "#kontakt"}
            target={car.link ? "_blank" : undefined}
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-400 transition hover:gap-2.5"
          >
            Se annonse <ChevronRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}

// ============================
// CARS
// ============================
function Cars() {
  const [activeCars, setActiveCars] = useState<CarType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    // Opt in to real ads when testing a production build with a local PHP server.
    // Vite's `npm run dev` cannot execute PHP, so it keeps showing demo cars by default.
    const showLocalDemos = isLocal && new URLSearchParams(window.location.search).get('liveCars') !== '1';

    if (showLocalDemos) {
      // Simulate slight network delay for premium loader experience locally
      const timer = setTimeout(() => {
        setActiveCars(cars);
        setLoading(false);
      }, 600);
      return () => clearTimeout(timer);
    } else {
      // Production: Fetch live FINN.no listings from our secure PHP proxy
      fetch(siteUrl("api/cars.php"))
        .then((res) => {
          if (!res.ok) throw new Error(`FINN API HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          if (Array.isArray(data)) {
            setActiveCars(data);
          } else {
            throw new Error("Feil dataformat");
          }
          setLoading(false);
        })
        .catch((err) => {
          console.error("FINN Integration Error:", err);
          setError("Kunne ikke laste aktive FINN-annonser");
          // Fallback to static mock data so the site never looks blank
          setActiveCars(cars);
          setLoading(false);
        });
    }
  }, []);

  return (
    <section id="biler" className="relative bg-slate-900 py-24">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(34,211,238,0.06),_transparent_60%)]" />
      <div className="relative mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <Car className="h-3.5 w-3.5" /> Vårt utvalg
          </div>
          <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
            Finn bilen som passer <span className="text-cyan-400">deg</span>
          </h2>
          <p className="mt-4 text-slate-400">
           Utforsk vårt utvalg av nøye utvalgte bruktbiler - fra praktiske
            familiebiler til sporty favoritter. Alle er EU-godkjent og klar
            for vei.
          </p>
        </div>

        {/* LOADING STATE */}
        {loading ? (
          <div className="mt-20 flex flex-col items-center justify-center space-y-4">
            <Loader2 className="h-10 w-10 animate-spin text-cyan-400" />
            <p className="text-slate-400 text-sm">Henter oppdaterte bilannonser fra FINN.no...</p>
          </div>
        ) : (
          <>
            {/* ERROR NOTIFICATION (only in production fallback) */}
            {error && (
              <div className="mt-8 mx-auto max-w-md rounded-2xl bg-amber-500/10 border border-amber-500/20 p-4 text-center text-amber-400 text-sm">
                ⚠️ {error}. Viser demo-biler i stedet.
              </div>
            )}

            {/* CARS GRID */}
            {activeCars.length ? (
              <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {activeCars.map((car) => (
                  <CarCard key={car.id} car={car} />
                ))}
              </div>
            ) : (
              <p className="mt-14 text-center text-slate-400">Ingen aktive bilannonser akkurat nå. Ta gjerne kontakt med oss!</p>
            )}
          </>
        )}

        <div className="mt-14 text-center">
          <a
            href="#kontakt"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-base font-semibold text-white transition hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-cyan-400"
          >
            Ønsker du en annen bil? Ta kontakt
            <ArrowRight className="h-5 w-5" />
          </a>
        </div>
      </div>
    </section>
  );
}

// ============================
// SERVICES
// ============================
function Services() {
  const services = [
    {
      title: "Kjøp av bil",
      text: "Stort og nøye utvalgte bruktbiler i ulike prisklasser. Alle biler er EU-godkjent, fri for heftelser og ferdig registrert.",
      icon: <Car className="h-7 w-7" />,
    },
    {
      title: "Salg av bil",
      text: "Selger du bilen din? Vi gir deg et rettferdig og konkurransedyktig tilbud. Rask, enkel og uforpliktende verdivurdering.",
      icon: <Wallet className="h-7 w-7" />,
    },
    {
      title: "Innbytte",
      text: "Bytt din gamle bil mot en ny - rett og slett. Vi trekker beløpet fra prisen på din nye bil, og du sparer tid og penger.",
      icon: <Handshake className="h-7 w-7" />,
    },
    {
      title: "Finansiering",
      text: "Trenger du lån eller leasing? Vi hjelper deg med fleksible løsninger gjennom våre samarbeidspartnere - enkelt og oversiktelig.",
      icon: <FileCheck className="h-7 w-7" />,
    },
  ];

  return (
    <section id="tjenester" className="relative bg-slate-950 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <Settings className="h-3.5 w-3.5" /> Våre tjenester
          </div>
          <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
            Alt du trenger -{" "}
            <span className="text-cyan-400">på ett sted</span>
          </h2>
          <p className="mt-4 text-slate-400">
            Vi hjelper deg gjennom hele bilhandelsprosessen - fra første spørsmål
            til du sitter bak rattet i din nye bil.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s, idx) => (
            <div
              key={s.title}
              className="group relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-b from-slate-900 to-slate-950 p-7 transition hover:border-cyan-500/30 hover:shadow-lg hover:shadow-cyan-500/10"
            >
              <div className="absolute -right-8 -top-8 text-7xl font-black text-white/[0.03] transition group-hover:text-cyan-500/10">
                {String(idx + 1).padStart(2, "0")}
              </div>
              <div className="relative">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20">
                  {s.icon}
                </div>
                <h3 className="mt-5 text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                  {s.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}



// ============================
// CTA / CONTACT
// ============================
function ContactCTA() {
  return (
    <section id="kontakt" className="relative bg-slate-900 py-24">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(34,211,238,0.06),_transparent_60%)]" />
      <div className="relative mx-auto max-w-7xl px-6">
        <div className="overflow-hidden rounded-[2.5rem] border border-cyan-500/20 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-8 sm:p-14 shadow-2xl">
          <div className="grid gap-12 lg:grid-cols-12 items-center">
            
            {/* Left: Company & Contact Details */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6 text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-400 w-fit">
                <Mail className="h-3.5 w-3.5" /> Kontakt
              </div>
              
              <h2 className="text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
                Kontakt <span className="text-cyan-400">MR BILSALG AS</span>
              </h2>
              
              <p className="text-base text-slate-400 max-w-lg leading-relaxed">
                Ta gjerne kontakt med oss på telefon eller besøk vårt bilutsalg i Stavanger.
              </p>

              <div className="mt-8 space-y-6">
                {/* Phone */}
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20">
                    <Phone className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider">Telefon</h4>
                    <p className="mt-1 text-lg font-extrabold text-cyan-400">
                      <a href="tel:+4746261942" className="hover:underline">+47 462 61 942</a>
                    </p>
                  </div>
                </div>

                {/* Email */}
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20">
                    <Mail className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider">E-post</h4>
                    <p className="mt-1 text-base font-extrabold text-cyan-400">
                      <a href="mailto:post@mrbilsalg.no" className="hover:underline">post@mrbilsalg.no</a>
                    </p>
                  </div>
                </div>

                {/* Address */}
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider">Besøksadresse</h4>
                    <p className="mt-1 text-base text-slate-300">
                      Hillevågsveien 93, 4016 Stavanger
                    </p>
                  </div>
                </div>

                {/* Company Org Info */}
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider">Foretak & Org.nr</h4>
                    <p className="mt-1 text-base text-slate-300">
                      MR BILSALG AS (Org.nr: 932 461 749 MVA)
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions Button Row */}
              <div className="flex flex-col sm:flex-row gap-4 pt-6">
                <a 
                  href="tel:+4746261942" 
                  className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 py-4 rounded-xl text-center shadow-lg shadow-cyan-500/20 transition duration-300 flex items-center justify-center gap-2"
                >
                  <Phone className="h-5 w-5" />
                  <span>Ring: +47 462 61 942</span>
                </a>
                <a 
                  href="https://maps.google.com/?q=Hillev%C3%A5gsveien+93+4016+Stavanger" 
                  target="_blank" 
                  rel="noreferrer"
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-white font-bold px-8 py-4 rounded-xl text-center transition duration-300 flex items-center justify-center gap-2"
                >
                  <MapPin className="h-5 w-5 text-cyan-400" />
                  <span>Veibeskrivelse</span>
                </a>
              </div>
            </div>

            {/* Right: Map Viewport */}
            <div className="lg:col-span-5 h-[350px] lg:h-[450px] w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative">
              <iframe 
                src="https://maps.google.com/maps?q=Hillev%C3%A5gsveien%2093,%204016%20Stavanger&t=&z=15&ie=UTF8&iwloc=&output=embed" 
                className="absolute inset-0 w-full h-full border-0"
                title="MR BILSALG AS Beliggenhet"
                allowFullScreen
              />
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}

// ============================
// FOOTER
// ============================
function Footer() {
  return (
    <footer className="border-t border-white/5 bg-slate-950 py-14">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-10 md:grid-cols-4 items-start text-center md:text-left">
          {/* Column 1: Large Branding Badge */}
          <div className="flex flex-col items-center md:items-start justify-center">
            <img src={siteUrl("logo-large.png")} alt="MR BILSALG AS - Kjøp, Salg, Innbytte" className="h-32 sm:h-40 w-auto object-contain -ml-2" />
          </div>

          {/* Column 2: About Text */}
          <div className="flex flex-col items-center md:items-start">
            <p className="text-sm leading-relaxed text-slate-400">
              Profesjonell bilforhandler med fokus på kvalitet, trygghet og
              kundetilfredshet. Vi gjør bilkjøpet enkelt og trygt - fra første
              møte til du kjører bilen hjem.
            </p>
            <div className="mt-5 flex items-center gap-2 text-sm text-slate-500 justify-center md:justify-start">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              MR Bilsalg AS · Org.nr. 932 461 749 MVA
            </div>
          </div>

          {/* Column 3: Navigasjon */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">
              Navigasjon
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><a href="#om-oss" className="hover:text-cyan-400">Om oss</a></li>
              <li><a href="#biler" className="hover:text-cyan-400">Våre biler</a></li>
              <li><a href="#tjenester" className="hover:text-cyan-400">Tjenester</a></li>
              <li><a href="#kontakt" className="hover:text-cyan-400">Kontakt</a></li>
            </ul>
          </div>

          {/* Column 4: Kontakt */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">
              Kontakt
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 text-cyan-400" />
                <a href="tel:+4746261942" className="hover:text-cyan-400">
                  +47 462 61 942
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 text-cyan-400" />
                <a href="mailto:post@mrbilsalg.no" className="hover:text-cyan-400">
                  post@mrbilsalg.no
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-cyan-400" />
                <span>Hillevågsveien 93, 4016 Stavanger</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 text-cyan-400" />
                <span>Man-lør: Etter avtale</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/5 pt-8 text-xs text-slate-500 sm:flex-row">
          <div>© {new Date().getFullYear()} MR Bilsalg AS. Alle rettigheter forbeholdt.</div>
          <div className="flex items-center gap-4">
            <a href="#" className="hover:text-cyan-400">Personvernerklæring</a>
            <span className="text-slate-700">·</span>
            <a href="#" className="hover:text-cyan-400">Vilkår</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

// ============================
// APP
// ============================
export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 font-sans text-white antialiased">
      <Navbar />
      <main>
        <Hero />
        <About />
        <Cars />
        <Services />
        <ContactCTA />
      </main>
      <Footer />
    </div>
  );
}

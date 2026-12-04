import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { siteUrl } from "../utils/siteUrl";

type ConditionKey = "body" | "tires" | "engine" | "transmission" | "glass" | "interior" | "exhaust";
type HistoryKey = "mileageAccurate" | "serviceHistory" | "boughtNew" | "rentalHistory" | "equipmentWorks" | "accidentHistory" | "paintWork" | "liens" | "salvageTitle";
type SaleForm = {
  registration: string;
  mileage: string;
  comment: string;
  equipment: string[];
  conditions: Record<ConditionKey, string>;
  history: Record<HistoryKey, string>;
  lienDetails: string;
  damageDetails: string;
  fullName: string;
  phone: string;
  email: string;
  contactConsent: boolean;
};

const steps = ["Bil og kilometer", "Utstyr og tilstand", "Bilder", "Kontakt"];
const conditionOptions = ["Ikke oppgitt", "Svært god", "God", "Normal bruksslitasje", "Bør undersøkes", "Ukjent"];
const conditions: { key: ConditionKey; label: string }[] = [
  { key: "body", label: "Karosseri og lakk" },
  { key: "tires", label: "Dekk og hjul" },
  { key: "engine", label: "Motor" },
  { key: "transmission", label: "Girkasse / clutch" },
  { key: "glass", label: "Glass" },
  { key: "interior", label: "Interiør" },
  { key: "exhaust", label: "Eksosanlegg" },
];
const historyFields: { key: HistoryKey; label: string }[] = [
  { key: "mileageAccurate", label: "Er kilometerstanden korrekt?" },
  { key: "serviceHistory", label: "Finnes servicehistorikk?" },
  { key: "boughtNew", label: "Kjøpte du bilen ny?" },
  { key: "rentalHistory", label: "Har bilen vært leasing- eller leiebil?" },
  { key: "equipmentWorks", label: "Fungerer utstyr og tilbehør?" },
  { key: "accidentHistory", label: "Har bilen vært skadet i en ulykke?" },
  { key: "paintWork", label: "Har bilen hatt lakkarbeid?" },
  { key: "liens", label: "Er det heftelser på bilen?" },
  { key: "salvageTitle", label: "Har bilen vært kondemnert / gjenoppbygd?" },
];
const equipmentOptions = [
  "Vinterhjul følger med",
  "Sommerhjul følger med",
  "2 originalnøkler",
  "Servicehefte / servicehistorikk",
  "Hengerfeste",
  "Ladekabel følger med (elbil)",
  "Tidligere kollisjonsskadet",
  "Kjente skader eller mangler",
];
const inputClass = "mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15";

function emptyForm(): SaleForm {
  return {
    registration: "",
    mileage: "",
    comment: "",
    equipment: [],
    conditions: { body: "", tires: "", engine: "", transmission: "", glass: "", interior: "", exhaust: "" },
    history: { mileageAccurate: "", serviceHistory: "", boughtNew: "", rentalHistory: "", equipmentWorks: "", accidentHistory: "", paintWork: "", liens: "", salvageTitle: "" },
    lienDetails: "",
    damageDetails: "",
    fullName: "",
    phone: "",
    email: "",
    contactConsent: false,
  };
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function SellCarWizard() {
  const [form, setForm] = useState<SaleForm>(emptyForm);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const uploadInput = useRef<HTMLInputElement>(null);
  const wizardTop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const urls = photos.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [photos]);

  const plate = form.registration.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const registrationUrl = /^[A-Z]{2}\d{5}$/.test(plate)
    ? `https://www.vegvesen.no/kjoretoy/kjop-og-salg/kjoretoyopplysninger/sjekk-kjoretoyopplysninger/?registreringsnummer=${encodeURIComponent(plate)}`
    : "";

  const update = (key: keyof SaleForm, value: string | boolean | string[]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const validateStep = () => {
    setError("");
    if (step === 0) {
      if (!/^[A-Z]{2}\d{5}$/.test(plate)) {
        setError("Skriv inn et gyldig registreringsnummer med to bokstaver og fem tall.");
        return false;
      }
      const mileage = Number(form.mileage);
      if (!form.mileage || !Number.isInteger(mileage) || mileage < 0 || mileage > 2_000_000) {
        setError("Fyll inn en gyldig kilometerstand.");
        return false;
      }
    }
    if (step === 3) {
      if (form.fullName.trim().length < 2) {
        setError("Fyll inn fullt navn.");
        return false;
      }
      const digits = form.phone.replace(/\D/g, "");
      if (digits.length < 6 || digits.length > 15) {
        setError("Fyll inn et gyldig mobilnummer.");
        return false;
      }
      if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setError("Kontroller e-postadressen, eller la feltet stå tomt.");
        return false;
      }
      if (!form.contactConsent) {
        setError("Bekreft at vi kan kontakte deg om denne henvendelsen.");
        return false;
      }
    }
    return true;
  };

  const moveTo = (nextStep: number) => {
    setStep(nextStep);
    setError("");
    wizardTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const addPhotos = (incoming: FileList | File[]) => {
    setPhotoError("");
    const valid: File[] = [];
    const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
    let total = photos.reduce((sum, file) => sum + file.size, 0);
    for (const file of Array.from(incoming)) {
      if (!allowed.has(file.type)) {
        setPhotoError("Bruk JPG-, PNG- eller WebP-bilder.");
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        setPhotoError(`${file.name} er større enn 8 MB.`);
        continue;
      }
      if (photos.length + valid.length >= 10) {
        setPhotoError("Du kan laste opp maksimalt 10 bilder.");
        break;
      }
      total += file.size;
      if (total > 25 * 1024 * 1024) {
        setPhotoError("Samlet bildestørrelse kan ikke overstige 25 MB.");
        break;
      }
      valid.push(file);
    }
    if (valid.length) setPhotos((previous) => [...previous, ...valid]);
    if (uploadInput.current) uploadInput.current.value = "";
  };

  const toggleEquipment = (value: string) => {
    setForm((previous) => ({
      ...previous,
      equipment: previous.equipment.includes(value)
        ? previous.equipment.filter((item) => item !== value)
        : [...previous.equipment, value],
    }));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateStep()) return;
    setSubmitting(true);
    setError("");
    const body = new FormData();
    body.set("registration", plate);
    body.set("mileage", form.mileage);
    body.set("comment", form.comment);
    body.set("equipment", JSON.stringify(form.equipment));
    body.set("conditions", JSON.stringify(form.conditions));
    body.set("history", JSON.stringify(form.history));
    body.set("lienDetails", form.lienDetails);
    body.set("damageDetails", form.damageDetails);
    body.set("fullName", form.fullName.trim());
    body.set("phone", form.phone.trim());
    body.set("email", form.email.trim());
    body.set("contactConsent", form.contactConsent ? "1" : "0");
    const formElement = event.currentTarget;
    body.set("website", String(new FormData(formElement).get("website") ?? "")); // Honeypot, hidden from real visitors.
    body.set("startedAt", String(startedAt));
    photos.forEach((file) => body.append("photos[]", file, file.name));

    try {
      const response = await fetch(siteUrl("api/sell-car.php"), { method: "POST", body });
      const result = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !result?.ok) {
        throw new Error(result?.error || "Kunne ikke sende skjemaet akkurat nå. Prøv igjen, eller kontakt oss på post@mrbilsalg.no.");
      }
      setSent(true);
      wizardTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Noe gikk galt. Prøv igjen.");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldLabel = "block text-sm font-medium text-slate-200";

  return (
    <section id="selg-din-bil" className="relative scroll-mt-24 overflow-hidden bg-slate-900 py-20 sm:py-24">
      <div className="pointer-events-none absolute -right-32 top-20 h-80 w-80 rounded-full bg-cyan-500/[0.06] blur-3xl" />
      <div className="pointer-events-none absolute -left-32 bottom-0 h-80 w-80 rounded-full bg-sky-500/[0.05] blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/[0.08] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <Award className="h-4 w-4" /> Gratis og uforpliktende
          </div>
          <h2 className="mt-5 text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
            Selg bilen din <span className="text-cyan-400">trygt og enkelt</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Vi kjøper bilen din direkte – uten annonser, visninger eller stress. Fortell oss litt om bilen, så vurderer vi den og gir deg et ærlig, markedsbasert tilbud. Du får svar innen 24 timer, helt uten forpliktelser.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-400">
            {["Direkte kjøp", "Rask tilbakemelding", "Trygg prosess"].map((item) => (
              <span key={item} className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-cyan-400" />{item}</span>
            ))}
          </div>
        </div>

        <div ref={wizardTop} className="mx-auto mt-10 max-w-4xl scroll-mt-28">
          {!sent ? (
            <form onSubmit={submit} noValidate>
              <div aria-hidden="true" className="pointer-events-none absolute left-[-10000px] top-auto h-px w-px overflow-hidden opacity-0">
                <label htmlFor="sell-website">Leave this field empty</label>
                <input id="sell-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>
              <div className="mb-5 grid grid-cols-4 gap-2 sm:gap-4" aria-label="Skjemafremdrift">
                {steps.map((label, index) => (
                  <div key={label} aria-current={step === index ? "step" : undefined} className="flex items-center gap-2">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${index < step ? "bg-cyan-400 text-slate-950" : index === step ? "bg-cyan-500 text-slate-950 ring-4 ring-cyan-500/15" : "bg-slate-800 text-slate-400"}`}>
                      {index < step ? <Check className="h-4 w-4" /> : index + 1}
                    </span>
                    <span className={`hidden text-xs font-medium sm:block ${index === step ? "text-white" : "text-slate-500"}`}>{label}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl border border-white/10 bg-slate-950/90 p-5 shadow-2xl shadow-black/20 sm:p-8">
                <div className="mb-7 flex items-start justify-between gap-4 border-b border-white/5 pb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">Steg {step + 1} av 4</p>
                    <h3 className="mt-1 text-2xl font-bold text-white">{steps[step]}</h3>
                  </div>
                  <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-cyan-400" aria-hidden="true" />
                </div>

                {step === 0 && (
                  <div className="space-y-5">
                    <div>
                      <label className={fieldLabel} htmlFor="sell-registration">Bilens registreringsnummer <span className="text-cyan-400">*</span></label>
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <input
                          id="sell-registration"
                          value={form.registration}
                          onChange={(event) => update("registration", event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7))}
                          className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 font-semibold uppercase tracking-widest text-white outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15 sm:flex-1"
                          placeholder="AB12345"
                          autoComplete="off"
                          required
                        />
                        <a
                          href={registrationUrl || undefined}
                          target="_blank"
                          rel="noreferrer"
                          aria-disabled={!registrationUrl}
                          className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${registrationUrl ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20" : "pointer-events-none border-white/5 bg-slate-900 text-slate-600"}`}
                        >
                          Sjekk hos Statens vegvesen <ExternalLink className="h-4 w-4" />
                        </a>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">Vi henter ikke data automatisk. Bruk lenken for å kontrollere opplysningene hos Statens vegvesen.</p>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className={fieldLabel} htmlFor="sell-mileage">Kilometerstand <span className="text-cyan-400">*</span></label>
                        <input id="sell-mileage" type="number" inputMode="numeric" min="0" max="2000000" step="1" value={form.mileage} onChange={(event) => update("mileage", event.target.value)} className={inputClass} placeholder="For eksempel 85 000" required />
                      </div>
                      <div className="flex items-end text-xs leading-relaxed text-slate-500">Et omtrentlig tall er bedre enn et tomt felt. Du kan utdype historikk og tilstand i neste steg.</div>
                    </div>
                    <div>
                      <label className={fieldLabel} htmlFor="sell-comment">Kommentar om bilen <span className="font-normal text-slate-500">(valgfritt)</span></label>
                      <textarea id="sell-comment" rows={3} maxLength={2500} value={form.comment} onChange={(event) => update("comment", event.target.value)} className={inputClass} placeholder="Modell, årsmodell, hvorfor du vurderer å selge …" />
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-7">
                    <fieldset>
                      <legend className="text-sm font-semibold text-white">Utstyr og opplysninger</legend>
                      <p className="mb-3 mt-1 text-xs text-slate-500">Velg alt som passer. Opplysninger om skade er nyttige for en riktig vurdering.</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {equipmentOptions.map((item) => {
                          const checked = form.equipment.includes(item);
                          return (
                            <label key={item} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm transition ${checked ? "border-cyan-500/40 bg-cyan-500/[0.08] text-white" : "border-white/10 bg-slate-900/60 text-slate-300 hover:border-white/20"}`}>
                              <input type="checkbox" checked={checked} onChange={() => toggleEquipment(item)} className="h-4 w-4 accent-cyan-400" />
                              <span>{item}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>

                    <fieldset>
                      <legend className="text-sm font-semibold text-white">Hvordan vil du beskrive tilstanden?</legend>
                      <p className="mb-3 mt-1 text-xs text-slate-500">Velg det som passer – eller la stå som «Ikke oppgitt».</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {conditions.map(({ key, label }) => (
                          <label key={key} className="text-sm text-slate-300">
                            {label}
                            <select value={form.conditions[key]} onChange={(event) => setForm((previous) => ({ ...previous, conditions: { ...previous.conditions, [key]: event.target.value } }))} className={inputClass}>
                              {conditionOptions.map((option) => <option key={option} value={option === "Ikke oppgitt" ? "" : option}>{option}</option>)}
                            </select>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <fieldset>
                      <legend className="text-sm font-semibold text-white">Historikk</legend>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {historyFields.map(({ key, label }) => (
                          <label key={key} className="text-sm text-slate-300">
                            {label}
                            <select value={form.history[key]} onChange={(event) => setForm((previous) => ({ ...previous, history: { ...previous.history, [key]: event.target.value } }))} className={inputClass}>
                              <option value="">Ikke oppgitt</option><option value="Ja">Ja</option><option value="Nei">Nei</option><option value="Ukjent">Ukjent</option>
                            </select>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    {form.history.liens === "Ja" && (
                      <div>
                        <label className={fieldLabel} htmlFor="sell-lien">Hvem har pant/heftelse? <span className="font-normal text-slate-500">(valgfritt)</span></label>
                        <input id="sell-lien" value={form.lienDetails} onChange={(event) => update("lienDetails", event.target.value)} className={inputClass} maxLength={200} placeholder="Bank eller finansieringsselskap" />
                      </div>
                    )}
                    <div>
                      <label className={fieldLabel} htmlFor="sell-damage">Beskriv gjerne skader eller mangler <span className="font-normal text-slate-500">(valgfritt)</span></label>
                      <textarea id="sell-damage" rows={3} maxLength={2500} value={form.damageDetails} onChange={(event) => update("damageDetails", event.target.value)} className={inputClass} placeholder="Hvor sitter skaden, hva fungerer ikke, eller hva bør vi vite?" />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <p className="text-sm leading-relaxed text-slate-300">Bilder gjør det enklere å vurdere bilen og gi et presist tilbud. Ta gjerne bilder av front, sider, bakpart, interiør og eventuelle skader.</p>
                    <div
                      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(event) => { event.preventDefault(); setDragging(false); addPhotos(event.dataTransfer.files); }}
                      className={`mt-5 rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-9 ${dragging ? "border-cyan-400 bg-cyan-500/10" : "border-white/15 bg-slate-900/50 hover:border-cyan-500/40"}`}
                    >
                      <input ref={uploadInput} id="sell-photos" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => event.target.files && addPhotos(event.target.files)} className="sr-only" />
                      <ImagePlus className="mx-auto h-9 w-9 text-cyan-400" />
                      <label htmlFor="sell-photos" className="mt-3 inline-block cursor-pointer font-semibold text-white hover:text-cyan-300">Klikk for å velge bilder</label>
                      <p className="mt-1 text-sm text-slate-400">eller dra og slipp dem her</p>
                      <p className="mt-3 text-xs text-slate-500">JPG, PNG eller WebP · maks. 10 bilder · 8 MB per bilde · 25 MB samlet</p>
                    </div>
                    {photoError && <p className="mt-3 text-sm text-rose-300" role="alert">{photoError}</p>}
                    {photos.length > 0 && (
                      <div className="mt-5">
                        <p className="mb-3 text-sm font-medium text-slate-300">Valgte bilder ({photos.length}/10)</p>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                          {photos.map((file, index) => (
                            <div key={`${file.name}-${file.lastModified}-${index}`} className="group relative overflow-hidden rounded-xl border border-white/10 bg-slate-900">
                              <img src={previews[index]} alt={`Forhåndsvisning ${index + 1}: ${file.name}`} className="aspect-[4/3] w-full object-cover" />
                              <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-xs text-slate-400"><span className="truncate">{file.name}</span><span className="shrink-0">{formatSize(file.size)}</span></div>
                              <button type="button" onClick={() => setPhotos((previous) => previous.filter((_, fileIndex) => fileIndex !== index))} aria-label={`Fjern ${file.name}`} className="absolute right-2 top-2 rounded-lg bg-slate-950/85 p-2 text-white transition hover:bg-rose-600"><Trash2 className="h-4 w-4" /></button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <p className="mt-4 text-xs text-slate-500">Bilder behandles midlertidig for å sendes med forespørselen, og lagres ikke som offentlige filer på nettstedet.</p>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className={fieldLabel} htmlFor="sell-name">Fullt navn <span className="text-cyan-400">*</span></label>
                        <input id="sell-name" autoComplete="name" maxLength={120} value={form.fullName} onChange={(event) => update("fullName", event.target.value)} className={inputClass} placeholder="Ditt navn" required />
                      </div>
                      <div>
                        <label className={fieldLabel} htmlFor="sell-phone">Mobilnummer <span className="text-cyan-400">*</span></label>
                        <input id="sell-phone" type="tel" autoComplete="tel" maxLength={32} value={form.phone} onChange={(event) => update("phone", event.target.value)} className={inputClass} placeholder="+47 000 00 000" required />
                      </div>
                    </div>
                    <div>
                      <label className={fieldLabel} htmlFor="sell-email">E-postadresse <span className="font-normal text-slate-500">(valgfritt – for kopi av henvendelsen)</span></label>
                      <input id="sell-email" type="email" autoComplete="email" maxLength={254} value={form.email} onChange={(event) => update("email", event.target.value)} className={inputClass} placeholder="navn@epost.no" />
                      <p className="mt-2 text-xs text-slate-500">Hvis du oppgir e-post, sender vi deg en kopi av informasjonen og bildene.</p>
                    </div>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-slate-900/60 p-4 text-sm text-slate-300">
                      <input type="checkbox" checked={form.contactConsent} onChange={(event) => update("contactConsent", event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-cyan-400" />
                      <span>Jeg godtar at MR Bilsalg kontakter meg om denne bilvurderingen. Opplysningene brukes til å behandle forespørselen.</span>
                    </label>
                    <div className="flex gap-3 rounded-xl border border-cyan-500/15 bg-cyan-500/[0.04] p-4 text-xs leading-relaxed text-slate-400">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <p>Opplysningene og eventuelle bilder sendes sikkert via e-post til MR Bilsalg. Bildefilene lagres ikke permanent på nettstedet. Vi tar normalt kontakt innen 24 timer.</p>
                    </div>
                  </div>
                )}

                {error && <div className="mt-5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200" role="alert">{error}</div>}

                <div className="mt-8 flex flex-col-reverse gap-3 border-t border-white/5 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  {step > 0 ? (
                    <button type="button" onClick={() => moveTo(step - 1)} disabled={submitting} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 font-semibold text-slate-200 transition hover:bg-white/5 disabled:opacity-50"><ArrowLeft className="h-4 w-4" /> Tilbake</button>
                  ) : <span className="hidden sm:block" />}
                  {step < 3 ? (
                    <button type="button" onClick={() => validateStep() && moveTo(step + 1)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-bold text-slate-950 transition hover:bg-cyan-400">Neste steg <ArrowRight className="h-4 w-4" /></button>
                  ) : (
                    <button type="submit" disabled={submitting} className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-wait disabled:opacity-60">
                      {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Sender …</> : <>Send inn informasjon om bilen <ArrowRight className="h-4 w-4" /></>}
                    </button>
                  )}
                </div>
              </div>
            </form>
          ) : (
            <div className="rounded-3xl border border-emerald-500/20 bg-slate-950/90 p-8 text-center shadow-2xl sm:p-12" role="status">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-300"><CheckCircle2 className="h-9 w-9" /></div>
              <h3 className="mt-5 text-2xl font-bold text-white">Takk! Vi har mottatt informasjonen.</h3>
              <p className="mx-auto mt-3 max-w-xl leading-relaxed text-slate-300">Vi går gjennom opplysningene om bilen din og tar kontakt innen 24 timer med en vurdering. Har du spørsmål i mellomtiden, kan du ringe <a className="font-semibold text-cyan-300 hover:underline" href="tel:+4746261942">+47 462 61 942</a>.</p>
              <p className="mt-6 inline-flex items-center gap-2 text-sm text-slate-400"><CheckCircle2 className="h-4 w-4 text-emerald-400" />Forespørselen er sendt til MR Bilsalg.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

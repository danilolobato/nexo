"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Scissors,
  Briefcase,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  Calendar,
  Sparkles,
  User,
  Phone,
} from "lucide-react";
import { addDaysToDateStr, formatCurrency } from "@/lib/utils";
import {
  createBookingAction,
  fetchNextSlotsAction,
} from "@/actions/bookings";
import type { TimeSlot } from "@/lib/availability";

interface ServiceItem {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: number;
}

export interface DemoOrganization {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  category: string;
  brandColor: string;
  services: ServiceItem[];
  initialSlots: TimeSlot[];
  initialDateStr: string;
}

// "hoy", "mañana" o el día completo (ej. "lunes, 7 de diciembre")
function dayLabel(dateStr: string, todayStr: string): string {
  if (dateStr === todayStr) return "hoy";
  if (dateStr === addDaysToDateStr(todayStr, 1)) return "mañana";
  return new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${dateStr}T00:00:00.000Z`));
}

export function InteractivePlayground({
  organizations,
  todayStr,
}: {
  organizations: DemoOrganization[];
  todayStr: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeOrg = organizations[activeIndex];

  const [selectedServiceId, setSelectedServiceId] = useState(
    activeOrg?.services[0]?.id ?? ""
  );
  const [dateStr, setDateStr] = useState(activeOrg?.initialDateStr ?? todayStr);
  const [slots, setSlots] = useState<TimeSlot[]>(
    activeOrg?.initialSlots ?? []
  );
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [bookedSuccess, setBookedSuccess] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!activeOrg) return null;

  const selectedService =
    activeOrg.services.find((s) => s.id === selectedServiceId) ??
    activeOrg.services[0];

  // Pide el primer día con horarios libres, empezando desde "from"
  const loadNext = async (orgId: string, duration: number, from?: string) => {
    const next = await fetchNextSlotsAction(orgId, duration, from);
    setDateStr(next.dateStr);
    setSlots(next.slots);
  };

  const handleSwitchOrg = (index: number) => {
    if (index === activeIndex) return;
    const nextOrg = organizations[index];
    setActiveIndex(index);
    setBookedSuccess(false);
    setFeedbackError(null);
    setSelectedTime("");
    // Se muestra enseguida lo que ya viene del servidor y después se refresca
    setDateStr(nextOrg.initialDateStr);
    setSlots(nextOrg.initialSlots);
    const firstService = nextOrg.services[0];
    setSelectedServiceId(firstService?.id ?? "");

    if (firstService) {
      startTransition(async () => {
        await loadNext(nextOrg.id, firstService.durationMinutes);
      });
    }
  };

  const handleSelectService = (service: ServiceItem) => {
    setSelectedServiceId(service.id);
    setSelectedTime("");
    setBookedSuccess(false);
    setFeedbackError(null);

    startTransition(async () => {
      await loadNext(activeOrg.id, service.durationMinutes);
    });
  };

  const handleQuickBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedTime) return;
    setFeedbackError(null);

    startTransition(async () => {
      const res = await createBookingAction({
        organizationId: activeOrg.id,
        slug: activeOrg.slug,
        serviceId: selectedService.id,
        dateStr,
        startTime: selectedTime,
        clientName,
        clientPhone,
        notes: "Reserva creada desde el simulador interactivo",
      });

      // En ambos casos se vuelve a pedir la lista real, desde el día actual:
      // si ese día se quedó sin lugar, pasa solo al siguiente
      if (res.error) {
        setFeedbackError(res.error);
        setSelectedTime("");
        await loadNext(activeOrg.id, selectedService.durationMinutes, dateStr);
        return;
      }

      await loadNext(activeOrg.id, selectedService.durationMinutes, dateStr);
      setSelectedTime("");
      setBookedSuccess(true);
      setClientName("");
      setClientPhone("");
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      {/* Selector de rubro */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="inline-flex p-1.5 bg-neutral-100 border border-neutral-200/80 rounded-2xl">
          {organizations.map((org, idx) => {
            const isSelected = idx === activeIndex;
            const Icon = org.category === "BARBER" ? Scissors : Briefcase;
            return (
              <button
                key={org.id}
                type="button"
                onClick={() => handleSwitchOrg(idx)}
                className={`relative flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-colors ${
                  isSelected
                    ? "text-neutral-950"
                    : "text-neutral-500 hover:text-neutral-800"
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId="activeRubroPill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 bg-white rounded-xl shadow-sm border border-neutral-200/70"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Icon
                    className="w-4 h-4"
                    style={{ color: isSelected ? org.brandColor : undefined }}
                  />
                  {org.category === "BARBER"
                    ? "Modo Barbería / Estudio"
                    : "Modo Empresa / Consultoría"}
                </span>
              </button>
            );
          })}
        </div>

        <Link
          href={`/r/${activeOrg.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
        >
          Abrir página pública completa
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Contenedor tipo ventana de producto */}
      <div className="bg-white border border-neutral-200/90 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.04)] overflow-hidden">
        {/* Barra superior de ventana */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-neutral-50/80 border-b border-neutral-200/70">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
            <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
            <span className="w-2.5 h-2.5 rounded-full bg-neutral-300" />
          </div>
          <div className="text-xs font-mono text-neutral-500 bg-white px-3 py-1 rounded-full border border-neutral-200/80">
            nexo.app/r/{activeOrg.slug}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            En vivo
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeOrg.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12"
          >
            {/* Columna izquierda: Identidad y Servicios */}
            <div className="lg:col-span-6 p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-neutral-200/70">
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-semibold shadow-sm"
                  style={{ backgroundColor: activeOrg.brandColor }}
                >
                  {activeOrg.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-950">
                    {activeOrg.name}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {activeOrg.tagline}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                  1. Elegí un servicio
                </p>
                <div className="space-y-2.5">
                  {activeOrg.services.map((service) => {
                    const isActive = service.id === selectedService?.id;
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => handleSelectService(service)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all ${
                          isActive
                            ? "bg-neutral-50/90 shadow-sm"
                            : "bg-white border-neutral-200/80 hover:border-neutral-300"
                        }`}
                        style={{
                          borderColor: isActive
                            ? activeOrg.brandColor
                            : undefined,
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-neutral-900 text-sm">
                              {service.name}
                            </p>
                            {service.description && (
                              <p className="text-xs text-neutral-500 mt-1 line-clamp-1">
                                {service.description}
                              </p>
                            )}
                          </div>
                          <span className="text-sm font-semibold tabular-nums text-neutral-900 shrink-0">
                            {formatCurrency(service.price)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-2.5 text-xs text-neutral-500">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{service.durationMinutes} min</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Columna derecha: Horarios reales y confirmación rápida */}
            <div className="lg:col-span-6 p-6 sm:p-8 bg-neutral-50/40 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    2. Horarios disponibles ({dayLabel(dateStr, todayStr)})
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs text-neutral-500 shrink-0">
                    <Calendar className="w-3.5 h-3.5" />
                    Tiempo real
                  </span>
                </div>

                {/* Aviso cuando hoy no hay lugar y se muestra otro día */}
                {dateStr !== todayStr && slots.length > 0 && (
                  <p className="mb-3 rounded-xl border border-neutral-200/80 bg-white px-3 py-2 text-xs text-neutral-500">
                    Hoy no hay turnos disponibles. Te mostramos el próximo día
                    con lugar.
                  </p>
                )}

                {slots.length === 0 && !isPending && (
                  <p className="rounded-2xl border border-dashed border-neutral-200 bg-white px-4 py-6 text-center text-xs text-neutral-500">
                    No hay horarios disponibles en los próximos 14 días. Probá
                    con otro servicio.
                  </p>
                )}

                <div
                  className={`grid grid-cols-3 sm:grid-cols-4 gap-2 transition-opacity ${
                    isPending ? "opacity-50 pointer-events-none" : "opacity-100"
                  }`}
                >
                  {slots.slice(0, 12).map((slot) => {
                    const isChosen = selectedTime === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => {
                          setSelectedTime(slot.startTime);
                          setBookedSuccess(false);
                          setFeedbackError(null);
                        }}
                        className={`py-2.5 px-3 rounded-xl text-xs font-medium tabular-nums border transition-all ${
                          !slot.available
                            ? "bg-neutral-100 text-neutral-300 border-transparent line-through cursor-not-allowed"
                            : isChosen
                            ? "text-white shadow-sm"
                            : "bg-white text-neutral-700 border-neutral-200/80 hover:border-neutral-400"
                        }`}
                        style={{
                          backgroundColor: isChosen
                            ? activeOrg.brandColor
                            : undefined,
                          borderColor: isChosen
                            ? activeOrg.brandColor
                            : undefined,
                        }}
                      >
                        {slot.startTime}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Formulario rápido de prueba */}
              <div className="mt-6 pt-5 border-t border-neutral-200/70">
                {bookedSuccess ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold">
                          ¡Turno reservado en la base real!
                        </p>
                        <p className="text-xs text-emerald-700">
                          Ya podés verlo reflejado en el Dashboard de gestión.
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/dashboard"
                      className="text-xs font-semibold underline shrink-0"
                    >
                      Ver agenda →
                    </Link>
                  </motion.div>
                ) : (
                  <form onSubmit={handleQuickBook} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="relative">
                        <User className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          required
                          placeholder="Tu nombre"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400"
                        />
                      </div>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-3" />
                        <input
                          type="tel"
                          required
                          placeholder="Teléfono / WhatsApp"
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400"
                        />
                      </div>
                    </div>

                    {feedbackError && (
                      <p className="text-xs text-red-600" role="alert">
                        {feedbackError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={!selectedTime || isPending}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-40 cursor-pointer"
                      style={{ backgroundColor: activeOrg.brandColor }}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {selectedTime
                        ? `Confirmar reserva a las ${selectedTime}`
                        : "Elegí un horario arriba para probar"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
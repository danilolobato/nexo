"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Phone,
  Sparkles,
  User,
  Mail,
  FileText,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import {
  createBookingAction,
  fetchAvailableSlotsAction,
} from "@/actions/bookings";
import type { TimeSlot } from "@/lib/availability";

interface ServiceOption {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: number;
}

function downloadCalendarEvent(params: {
  title: string;
  description: string;
  dateStr: string;
  startTime: string;
  durationMinutes: number;
}) {
  const { title, description, dateStr, startTime, durationMinutes } = params;
  const cleanDate = dateStr.replace(/-/g, "");
  const [h, m] = startTime.split(":").map(Number);
  const startTotal = h * 60 + m;
  const endTotal = startTotal + durationMinutes;
  const endH = String(Math.floor(endTotal / 60)).padStart(2, "0");
  const endM = String(endTotal % 60).padStart(2, "0");
  const startFormatted = `${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}00`;
  const endFormatted = `${endH}${endM}00`;

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nexo//Reservas//ES",
    "BEGIN:VEVENT",
    `DTSTART:${cleanDate}T${startFormatted}`,
    `DTEND:${cleanDate}T${endFormatted}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${description}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `turno-${dateStr}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

export function BookingFlow({
  organization,
  initialDateStr,
  initialSlots,
}: {
  organization: {
    id: string;
    name: string;
    slug: string;
    tagline: string | null;
    brandColor: string;
    services: ServiceOption[];
  };
  initialDateStr: string;
  initialSlots: TimeSlot[];
}) {
  const [selectedServiceId, setSelectedServiceId] = useState(
    organization.services[0]?.id ?? ""
  );
  const [dateStr, setDateStr] = useState(initialDateStr);
  const [slots, setSlots] = useState<TimeSlot[]>(initialSlots);
  const [selectedTime, setSelectedTime] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    serviceName: string;
    dateStr: string;
    startTime: string;
    clientName: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedService =
    organization.services.find((s) => s.id === selectedServiceId) ??
    organization.services[0];

  const reloadSlots = (nextDate: string, duration: number) => {
    startTransition(async () => {
      const updated = await fetchAvailableSlotsAction(
        organization.id,
        nextDate,
        duration
      );
      setSlots(updated);
    });
  };

  const handleServiceChange = (service: ServiceOption) => {
    setSelectedServiceId(service.id);
    setSelectedTime("");
    setErrorMsg(null);
    reloadSlots(dateStr, service.durationMinutes);
  };

  const handleDateChange = (nextDate: string) => {
    if (!nextDate || !selectedService) return;
    setDateStr(nextDate);
    setSelectedTime("");
    setErrorMsg(null);
    reloadSlots(nextDate, selectedService.durationMinutes);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedTime) return;
    setErrorMsg(null);

    startTransition(async () => {
      const res = await createBookingAction({
        organizationId: organization.id,
        slug: organization.slug,
        serviceId: selectedService.id,
        dateStr,
        startTime: selectedTime,
        clientName,
        clientPhone,
        clientEmail,
        notes,
      });

      if (res.error) {
        setErrorMsg(res.error);
        return;
      }

      setConfirmedBooking({
        serviceName: selectedService.name,
        dateStr,
        startTime: selectedTime,
        clientName: clientName.trim(),
      });
    });
  };

  const resetFlow = () => {
    setConfirmedBooking(null);
    setSelectedTime("");
    setClientName("");
    setClientPhone("");
    setClientEmail("");
    setNotes("");
    if (selectedService) {
      reloadSlots(dateStr, selectedService.durationMinutes);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-neutral-900 pb-20">
      {/* Encabezado limpio del negocio */}
      <header className="bg-white border-b border-neutral-200/80">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-semibold text-base shadow-xs"
              style={{ backgroundColor: organization.brandColor }}
            >
              {organization.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-neutral-950">
                {organization.name}
              </h1>
              {organization.tagline && (
                <p className="text-sm text-neutral-500">{organization.tagline}</p>
              )}
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-950 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver a Nexo
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 pt-10">
        <AnimatePresence mode="wait">
          {confirmedBooking ? (
            <motion.div
              key="confirmed"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="max-w-xl mx-auto bg-white border border-neutral-200/90 rounded-3xl p-8 text-center shadow-xs"
            >
              <div
                className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-white mb-4"
                style={{ backgroundColor: organization.brandColor }}
              >
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-semibold text-neutral-950">
                ¡Turno confirmado!
              </h2>
              <p className="text-sm text-neutral-500 mt-2">
                Te esperamos,{" "}
                <span className="font-medium text-neutral-800">
                  {confirmedBooking.clientName}
                </span>
                . Tu reserva quedó registrada en{" "}
                <span className="font-medium text-neutral-800">
                  {organization.name}
                </span>
                .
              </p>

              <div className="mt-6 p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70 text-left space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Servicio</span>
                  <span className="font-medium text-neutral-900">
                    {confirmedBooking.serviceName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Fecha</span>
                  <span className="font-medium tabular-nums text-neutral-900">
                    {confirmedBooking.dateStr}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Horario</span>
                  <span className="font-medium tabular-nums text-neutral-900">
                    {confirmedBooking.startTime} hs
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    downloadCalendarEvent({
                      title: `${confirmedBooking.serviceName} - ${organization.name}`,
                      description: `Reserva confirmada a nombre de ${confirmedBooking.clientName}`,
                      dateStr: confirmedBooking.dateStr,
                      startTime: confirmedBooking.startTime,
                      durationMinutes: selectedService?.durationMinutes ?? 45,
                    })
                  }
                  className="px-3.5 py-2 rounded-xl text-xs font-medium border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer"
                >
                  Descargar evento (.ics)
                </button>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Hola! Confirmo mi turno en ${organization.name} para ${confirmedBooking.serviceName} el ${confirmedBooking.dateStr} a las ${confirmedBooking.startTime} hs.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl text-xs font-medium border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70 transition-colors"
                >
                  Compartir por WhatsApp
                </a>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetFlow}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
                  style={{ backgroundColor: organization.brandColor }}
                >
                  Reservar otro turno
                </button>
                <Link
                  href="/dashboard"
                  className="px-4 py-2.5 rounded-xl text-sm font-medium bg-neutral-100 text-neutral-800 hover:bg-neutral-200/70 transition-colors"
                >
                  Ver en Dashboard
                </Link>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Columna izquierda: Servicio + Fecha y Hora */}
              <div className="lg:col-span-7 space-y-6">
                <section className="bg-white border border-neutral-200/80 rounded-3xl p-6">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-4">
                    1. Seleccioná un servicio
                  </h2>
                  <div className="space-y-2.5">
                    {organization.services.map((service) => {
                      const active = service.id === selectedService?.id;
                      return (
                        <button
                          key={service.id}
                          type="button"
                          onClick={() => handleServiceChange(service)}
                          className="w-full text-left p-4 rounded-2xl border transition-all bg-white cursor-pointer"
                          style={{
                            borderColor: active
                              ? organization.brandColor
                              : "#E5E5E5",
                            backgroundColor: active ? "#FAFAFA" : "#FFFFFF",
                          }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-medium text-neutral-950 text-sm">
                                {service.name}
                              </p>
                              {service.description && (
                                <p className="text-xs text-neutral-500 mt-1">
                                  {service.description}
                                </p>
                              )}
                            </div>
                            <span className="text-sm font-semibold tabular-nums text-neutral-950">
                              {formatCurrency(service.price)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-2.5 text-xs text-neutral-500">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{service.durationMinutes} minutos</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="bg-white border border-neutral-200/80 rounded-3xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                      2. Elegí fecha y horario
                    </h2>
                    <label className="inline-flex items-center gap-2 text-xs text-neutral-600">
                      <Calendar className="w-3.5 h-3.5" />
                      <input
                        type="date"
                        value={dateStr}
                        onChange={(e) => handleDateChange(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 font-medium tabular-nums"
                      />
                    </label>
                  </div>

                  {slots.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-neutral-50 border border-neutral-200/70 text-center text-sm text-neutral-500">
                      No hay horarios configurados o disponibles para la fecha
                      seleccionada. Probá con otro día.
                    </div>
                  ) : (
                    <div
                      className={`grid grid-cols-3 sm:grid-cols-4 gap-2.5 transition-opacity ${
                        isPending ? "opacity-50 pointer-events-none" : ""
                      }`}
                    >
                      {slots.map((slot) => {
                        const chosen = selectedTime === slot.startTime;
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.startTime)}
                            className={`py-2.5 px-3 rounded-xl text-xs font-medium tabular-nums border transition-all ${
                              !slot.available
                                ? "bg-neutral-100 text-neutral-300 border-transparent line-through cursor-not-allowed"
                                : chosen
                                ? "text-white shadow-xs cursor-pointer"
                                : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400 cursor-pointer"
                            }`}
                            style={{
                              backgroundColor: chosen
                                ? organization.brandColor
                                : undefined,
                              borderColor: chosen
                                ? organization.brandColor
                                : undefined,
                            }}
                          >
                            {slot.startTime}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* Columna derecha: Datos del cliente + Resumen */}
              <div className="lg:col-span-5">
                <form
                  onSubmit={handleSubmit}
                  className="bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-4 sticky top-6"
                >
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    3. Tus datos para confirmar
                  </h2>

                  {selectedService && (
                    <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70 space-y-1.5 text-sm">
                      <div className="flex items-center justify-between font-medium text-neutral-900">
                        <span>{selectedService.name}</span>
                        <span className="tabular-nums">
                          {formatCurrency(selectedService.price)}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 tabular-nums">
                        {dateStr}{" "}
                        {selectedTime ? `· ${selectedTime} hs` : "· Elegí hora"}
                      </p>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="relative">
                      <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        placeholder="Nombre y apellido"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400"
                      />
                    </div>

                    <div className="relative">
                      <Phone className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                      <input
                        type="tel"
                        required
                        placeholder="Teléfono / WhatsApp"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400"
                      />
                    </div>

                    <div className="relative">
                      <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        placeholder="Email (opcional)"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400"
                      />
                    </div>

                    <div className="relative">
                      <FileText className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                      <textarea
                        rows={2}
                        placeholder="Notas o preferencia (opcional)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400 resize-none"
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <p className="text-xs text-red-600 font-medium">{errorMsg}</p>
                  )}

                  <button
                    type="submit"
                    disabled={!selectedTime || isPending}
                    className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-40 cursor-pointer"
                    style={{ backgroundColor: organization.brandColor }}
                  >
                    <Sparkles className="w-4 h-4" />
                    {isPending
                      ? "Reservando..."
                      : selectedTime
                      ? `Confirmar turno (${selectedTime})`
                      : "Seleccioná un horario"}
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
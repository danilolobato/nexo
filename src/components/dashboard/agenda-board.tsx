"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  X,
  Clock,
  Search,
  Phone,
  Mail,
  FileText,
  Calendar,
  TrendingUp,
  Users,
  CheckCircle2,
  Plus,
} from "lucide-react";
import type { BookingStatus } from "@prisma/client";
import { formatCurrency, todayInTimeZone } from "@/lib/utils";
import {
  createBookingAction,
  fetchAvailableSlotsAction,
  updateBookingStatusAction,
} from "@/actions/bookings";
import type { TimeSlot } from "@/lib/availability";

export interface DashboardBooking {
  id: string;
  organizationId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  dateStr: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  notes: string | null;
  serviceName: string;
  servicePrice: number;
  serviceDuration: number;
}

export interface DashboardServiceOption {
  id: string;
  name: string;
  durationMinutes: number;
  price: number;
}

export interface DashboardOrganization {
  id: string;
  name: string;
  slug: string;
  category: string;
  brandColor: string;
  services: DashboardServiceOption[];
  bookings: DashboardBooking[];
}

const STATUS_META: Record<
  BookingStatus,
  { label: string; badgeClass: string }
> = {
  CONFIRMED: {
    label: "Confirmado",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  PENDING: {
    label: "Pendiente",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  COMPLETED: {
    label: "Completado",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  CANCELLED: {
    label: "Cancelado",
    badgeClass: "bg-neutral-100 text-neutral-500 border-neutral-200",
  },
};

export function AgendaBoard({
  organizations,
}: {
  organizations: DashboardOrganization[];
}) {
  const [selectedOrgId, setSelectedOrgId] = useState(
    organizations[0]?.id ?? ""
  );
  const [statusFilter, setStatusFilter] = useState<"ALL" | BookingStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);

  // Estados del modal de nuevo turno manual
  const [createOpen, setCreateOpen] = useState(false);
  const [newServiceId, setNewServiceId] = useState("");
  // CAMBIO: arranca vacío; se completa con la fecha de hoy al abrir el modal
  const [newDateStr, setNewDateStr] = useState("");
  const [newSlots, setNewSlots] = useState<TimeSlot[]>([]);
  const [newStartTime, setNewStartTime] = useState("");
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const currentOrg =
    organizations.find((o) => o.id === selectedOrgId) ?? organizations[0];

  if (!currentOrg) {
    return (
      <div className="bg-white border border-neutral-200 rounded-3xl p-8 text-center text-sm text-neutral-500">
        No hay negocios cargados todavía.
      </div>
    );
  }

  const loadModalSlots = (
    orgId: string,
    serviceId: string,
    dateValue: string
  ) => {
    const svc = currentOrg.services.find((s) => s.id === serviceId);
    if (!svc || !dateValue) return;
    startTransition(async () => {
      const slots = await fetchAvailableSlotsAction(
        orgId,
        dateValue,
        svc.durationMinutes
      );
      setNewSlots(slots);
    });
  };

  const openNewBookingModal = () => {
    const firstSvc = currentOrg.services[0];
    // CAMBIO: hoy según la zona horaria de Argentina (antes usaba UTC)
    const today = todayInTimeZone();
    setCreateError(null);
    setNewClientName("");
    setNewClientPhone("");
    setNewNotes("");
    setNewStartTime("");
    setNewSlots([]);
    setNewDateStr(today);
    setNewServiceId(firstSvc?.id ?? "");
    setCreateOpen(true);
    if (firstSvc) {
      loadModalSlots(currentOrg.id, firstSvc.id, today);
    }
  };

  const handleManualBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceId || !newStartTime) {
      setCreateError("Seleccioná un servicio y un horario disponible.");
      return;
    }
    setCreateError(null);

    startTransition(async () => {
      const res = await createBookingAction({
        organizationId: currentOrg.id,
        slug: currentOrg.slug,
        serviceId: newServiceId,
        dateStr: newDateStr,
        startTime: newStartTime,
        clientName: newClientName,
        clientPhone: newClientPhone,
        notes: newNotes || "Agendado manualmente desde el Dashboard",
      });

      if (res.error) {
        setCreateError(res.error);
        // NUEVO: el horario elegido ya no sirve; se vuelve a pedir la lista real
        setNewStartTime("");
        const svc = currentOrg.services.find((s) => s.id === newServiceId);
        if (svc) {
          setNewSlots(
            await fetchAvailableSlotsAction(
              currentOrg.id,
              newDateStr,
              svc.durationMinutes
            )
          );
        }
        return;
      }

      setCreateOpen(false);
    });
  };

  const orgBookings = currentOrg.bookings;

  const totalTurnos = orgBookings.filter((b) => b.status !== "CANCELLED").length;
  const confirmados = orgBookings.filter(
    (b) => b.status === "CONFIRMED" || b.status === "COMPLETED"
  ).length;
  const ingresosEstimados = orgBookings
    .filter((b) => b.status !== "CANCELLED")
    .reduce((acc, item) => acc + item.servicePrice, 0);

  const filteredBookings = orgBookings.filter((b) => {
    const matchesStatus = statusFilter === "ALL" || b.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      b.clientName.toLowerCase().includes(q) ||
      b.serviceName.toLowerCase().includes(q) ||
      b.clientPhone.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const selectedBooking =
    orgBookings.find((b) => b.id === activeBookingId) ?? null;

  const handleStatusChange = (bookingId: string, status: BookingStatus) => {
    startTransition(async () => {
      await updateBookingStatusAction(bookingId, status);
    });
  };

  return (
    <div className="space-y-6">
      {/* Encabezado + selector de negocio + botón nuevo turno */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
            Agenda y turnos
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Gestioná las reservas en tiempo real y actualizá el estado de cada cita.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 bg-white border border-neutral-200/80 rounded-2xl shadow-2xs">
            {organizations.map((org) => {
              const active = org.id === currentOrg.id;
              return (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => {
                    setSelectedOrgId(org.id);
                    setActiveBookingId(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? "text-white shadow-xs"
                      : "text-neutral-600 hover:text-neutral-950"
                  }`}
                  style={{
                    backgroundColor: active ? currentOrg.brandColor : undefined,
                  }}
                >
                  {org.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={openNewBookingModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-95 cursor-pointer"
            style={{ backgroundColor: currentOrg.brandColor }}
          >
            <Plus className="w-4 h-4" />
            Nuevo turno
          </button>
        </div>
      </div>

      {/* KPIs limpios */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 mb-2">
            <span>Turnos activos</span>
            <Users className="w-4 h-4 text-neutral-400" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-neutral-950">
            {totalTurnos}
          </p>
        </div>

        <div className="bg-white border border-neutral-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 mb-2">
            <span>Confirmados / Atendidos</span>
            <CheckCircle2 className="w-4 h-4 text-neutral-400" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-neutral-950">
            {confirmados}
          </p>
        </div>

        <div className="bg-white border border-neutral-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 mb-2">
            <span>Facturación estimada</span>
            <TrendingUp className="w-4 h-4 text-neutral-400" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-neutral-950">
            {formatCurrency(ingresosEstimados)}
          </p>
        </div>
      </div>

      {/* Barra de filtros + búsqueda */}
      <div className="bg-white border border-neutral-200/80 rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "ALL", label: "Todos" },
                { key: "CONFIRMED", label: "Confirmados" },
                { key: "PENDING", label: "Pendientes" },
                { key: "COMPLETED", label: "Completados" },
                { key: "CANCELLED", label: "Cancelados" },
              ] as const
            ).map((tab) => {
              const isSelected = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-neutral-950 text-white"
                      : "bg-neutral-100/80 text-neutral-600 hover:text-neutral-950"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar cliente o servicio..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:bg-white focus:border-neutral-400"
            />
          </div>
        </div>

        {/* Lista de turnos */}
        {filteredBookings.length === 0 ? (
          <div className="py-12 text-center text-sm text-neutral-500">
            No hay turnos que coincidan con el filtro actual.
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {filteredBookings.map((booking) => {
              const meta = STATUS_META[booking.status];
              return (
                <div
                  key={booking.id}
                  onClick={() => setActiveBookingId(booking.id)}
                  className="py-4 px-3 rounded-2xl hover:bg-neutral-50/90 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="bg-neutral-100 border border-neutral-200/70 rounded-2xl px-3.5 py-2 text-center shrink-0">
                      <p className="text-sm font-semibold tabular-nums text-neutral-950">
                        {booking.startTime}
                      </p>
                      <p className="text-[11px] tabular-nums text-neutral-400">
                        {booking.endTime}
                      </p>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-sm text-neutral-950">
                          {booking.clientName}
                        </p>
                        <span
                          className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-1 flex flex-wrap items-center gap-2">
                        <span>{booking.serviceName}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {booking.serviceDuration} min
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="w-3 h-3" />
                          {booking.dateStr}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between sm:justify-end gap-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-sm font-semibold tabular-nums text-neutral-900 mr-1">
                      {formatCurrency(booking.servicePrice)}
                    </span>

                    {booking.status !== "COMPLETED" && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          handleStatusChange(booking.id, "COMPLETED")
                        }
                        title="Marcar como completado"
                        className="p-2 rounded-xl border border-neutral-200 bg-white text-neutral-600 hover:text-emerald-700 hover:border-emerald-300 transition-colors cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}

                    {booking.status !== "CANCELLED" && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          handleStatusChange(booking.id, "CANCELLED")
                        }
                        title="Cancelar turno"
                        className="p-2 rounded-xl border border-neutral-200 bg-white text-neutral-600 hover:text-red-600 hover:border-red-300 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal para cargar turno manual */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCreateOpen(false)}
            className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[1px] flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleManualBookingSubmit}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white border border-neutral-200 rounded-3xl p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-neutral-950">
                    Nuevo turno en {currentOrg.name}
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Carga directa con validación de horarios libres.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-neutral-600">
                    Servicio
                  </label>
                  <select
                    value={newServiceId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setNewServiceId(nextId);
                      setNewStartTime("");
                      loadModalSlots(currentOrg.id, nextId, newDateStr);
                    }}
                    className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl bg-white"
                  >
                    {currentOrg.services.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {svc.name} ({svc.durationMinutes}m)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-neutral-600">
                    Fecha
                  </label>
                  <input
                    type="date"
                    required
                    // CAMBIO: no se pueden elegir días pasados (hoy en Argentina)
                    min={todayInTimeZone()}
                    value={newDateStr}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setNewDateStr(nextDate);
                      setNewStartTime("");
                      loadModalSlots(currentOrg.id, newServiceId, nextDate);
                    }}
                    className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-600">
                  Horario disponible
                </label>

                {/* NUEVO: aviso cuando no hay horarios para esa fecha */}
                {newSlots.length === 0 && !isPending && (
                  <p className="rounded-xl border border-dashed border-neutral-200 px-3 py-4 text-center text-xs text-neutral-500">
                    No hay horarios disponibles para esa fecha. Probá con otro
                    día o con otro servicio.
                  </p>
                )}

                <div className="grid grid-cols-4 gap-1.5 max-h-32 overflow-y-auto p-1">
                  {newSlots.map((slot) => {
                    const active = newStartTime === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setNewStartTime(slot.startTime)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-medium tabular-nums border ${
                          !slot.available
                            ? "bg-neutral-100 text-neutral-300 border-transparent line-through cursor-not-allowed"
                            : active
                            ? "text-white cursor-pointer"
                            : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400 cursor-pointer"
                        }`}
                        style={{
                          backgroundColor: active
                            ? currentOrg.brandColor
                            : undefined,
                          borderColor: active
                            ? currentOrg.brandColor
                            : undefined,
                        }}
                      >
                        {slot.startTime}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Nombre del cliente"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  className="px-3 py-2 text-xs border border-neutral-200 rounded-xl"
                />
                <input
                  type="tel"
                  required
                  placeholder="Teléfono"
                  value={newClientPhone}
                  onChange={(e) => setNewClientPhone(e.target.value)}
                  className="px-3 py-2 text-xs border border-neutral-200 rounded-xl"
                />
              </div>

              <input
                type="text"
                placeholder="Notas (opcional)"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl"
              />

              {createError && (
                <p className="text-xs text-red-600 font-medium" role="alert">
                  {createError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-neutral-100 text-neutral-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending || !newStartTime}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                  style={{ backgroundColor: currentOrg.brandColor }}
                >
                  {isPending ? "Guardando..." : "Guardar turno"}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Panel lateral de detalle */}
      <AnimatePresence>
        {selectedBooking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveBookingId(null)}
            className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px] flex justify-end"
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 flex flex-col justify-between shadow-xl"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                  <div>
                    <p className="text-xs font-medium text-neutral-400">
                      Detalle de reserva
                    </p>
                    <h2 className="text-lg font-semibold text-neutral-950 mt-0.5">
                      {selectedBooking.clientName}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveBookingId(null)}
                    className="p-2 rounded-xl hover:bg-neutral-100 text-neutral-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Servicio</span>
                    <span className="font-medium text-neutral-900">
                      {selectedBooking.serviceName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Fecha y hora</span>
                    <span className="font-medium tabular-nums text-neutral-900">
                      {selectedBooking.dateStr} · {selectedBooking.startTime} -{" "}
                      {selectedBooking.endTime}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Importe</span>
                    <span className="font-semibold tabular-nums text-neutral-950">
                      {formatCurrency(selectedBooking.servicePrice)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 text-sm">
                  <p className="flex items-center gap-2 text-neutral-700">
                    <Phone className="w-4 h-4 text-neutral-400" />
                    <span>{selectedBooking.clientPhone}</span>
                  </p>
                  {selectedBooking.clientEmail && (
                    <p className="flex items-center gap-2 text-neutral-700">
                      <Mail className="w-4 h-4 text-neutral-400" />
                      <span>{selectedBooking.clientEmail}</span>
                    </p>
                  )}
                  {selectedBooking.notes && (
                    <p className="flex items-start gap-2 text-neutral-600 bg-neutral-50 p-3 rounded-xl border border-neutral-200/60 text-xs">
                      <FileText className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                      <span>{selectedBooking.notes}</span>
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2.5">
                    Cambiar estado
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        "CONFIRMED",
                        "COMPLETED",
                        "PENDING",
                        "CANCELLED",
                      ] as BookingStatus[]
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={isPending}
                        onClick={() => handleStatusChange(selectedBooking.id, st)}
                        className={`py-2 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                          selectedBooking.status === st
                            ? "bg-neutral-950 text-white border-neutral-950"
                            : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
                        }`}
                      >
                        {STATUS_META[st].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveBookingId(null)}
                className="w-full py-2.5 rounded-xl bg-neutral-100 text-sm font-medium text-neutral-800 hover:bg-neutral-200/70 transition-colors cursor-pointer"
              >
                Cerrar panel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
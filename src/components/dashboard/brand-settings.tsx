"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  Sparkles,
  Clock,
  CalendarOff,
  Trash2,
  Plus,
} from "lucide-react";
import type { BusinessCategory } from "@prisma/client";
import {
  updateOrganizationAction,
  upsertAvailabilityAction,
  createBlockedSlotAction,
  deleteBlockedSlotAction,
} from "@/actions/services";

export interface AvailabilityRule {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface BlockedSlotItem {
  id: string;
  dateStr: string;
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
}

export interface EditableOrganization {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  category: BusinessCategory;
  brandColor: string;
  availabilities: AvailabilityRule[];
  blockedSlots: BlockedSlotItem[];
}

const COLOR_PRESETS = [
  { name: "Ámbar Estudio", value: "#D97706" },
  { name: "Azul Cobalto", value: "#2563EB" },
  { name: "Esmeralda", value: "#059669" },
  { name: "Terracota", value: "#C2410C" },
  { name: "Índigo", value: "#4F46E5" },
];

const DAYS_OF_WEEK = [
  { day: 1, label: "Lunes" },
  { day: 2, label: "Martes" },
  { day: 3, label: "Miércoles" },
  { day: 4, label: "Jueves" },
  { day: 5, label: "Viernes" },
  { day: 6, label: "Sábado" },
  { day: 0, label: "Domingo" },
];

export function BrandSettings({
  organizations,
}: {
  organizations: EditableOrganization[];
}) {
  const [selectedId, setSelectedId] = useState(organizations[0]?.id ?? "");
  const currentOrg =
    organizations.find((o) => o.id === selectedId) ?? organizations[0];

  const [name, setName] = useState(currentOrg?.name ?? "");
  const [tagline, setTagline] = useState(currentOrg?.tagline ?? "");
  const [category, setCategory] = useState<BusinessCategory>(
    currentOrg?.category ?? "BARBER"
  );
  const [brandColor, setBrandColor] = useState(
    currentOrg?.brandColor ?? "#2563EB"
  );
  const [savedNotice, setSavedNotice] = useState(false);

  // Estados para nuevo bloqueo
  const [blockDate, setBlockDate] = useState("");
  const [blockAllDay, setBlockAllDay] = useState(true);
  const [blockStart, setBlockStart] = useState("13:00");
  const [blockEnd, setBlockEnd] = useState("14:00");
  const [blockReason, setBlockReason] = useState("");

  const [isPending, startTransition] = useTransition();

  if (!currentOrg) return null;

  const handleSelectOrg = (id: string) => {
    const found = organizations.find((o) => o.id === id);
    if (!found) return;
    setSelectedId(found.id);
    setName(found.name);
    setTagline(found.tagline ?? "");
    setCategory(found.category);
    setBrandColor(found.brandColor);
    setSavedNotice(false);
  };

  const handleSaveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(false);

    startTransition(async () => {
      const res = await updateOrganizationAction({
        organizationId: currentOrg.id,
        currentSlug: currentOrg.slug,
        name,
        tagline,
        category,
        brandColor,
      });
      if (res.success) {
        setSavedNotice(true);
      }
    });
  };

  const handleDayUpdate = (
    dayOfWeek: number,
    patch: Partial<AvailabilityRule>
  ) => {
    const existing = currentOrg.availabilities.find(
      (a) => a.dayOfWeek === dayOfWeek
    );
    const nextRule: AvailabilityRule = {
      dayOfWeek,
      startTime: patch.startTime ?? existing?.startTime ?? "09:00",
      endTime: patch.endTime ?? existing?.endTime ?? "18:00",
      isActive: patch.isActive ?? existing?.isActive ?? false,
    };

    startTransition(async () => {
      await upsertAvailabilityAction({
        organizationId: currentOrg.id,
        slug: currentOrg.slug,
        ...nextRule,
      });
    });
  };

  const handleCreateBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockDate) return;

    startTransition(async () => {
      await createBlockedSlotAction({
        organizationId: currentOrg.id,
        slug: currentOrg.slug,
        dateStr: blockDate,
        startTime: blockAllDay ? undefined : blockStart,
        endTime: blockAllDay ? undefined : blockEnd,
        reason: blockReason,
      });
      setBlockDate("");
      setBlockReason("");
    });
  };

  return (
    <div className="space-y-8">
      {/* Header + Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
            Marca, horarios y bloqueos
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Configurá la identidad visual, la jornada semanal y las pausas o feriados.
          </p>
        </div>

        <div className="inline-flex p-1 bg-white border border-neutral-200/80 rounded-2xl">
          {organizations.map((org) => {
            const active = org.id === currentOrg.id;
            return (
              <button
                key={org.id}
                type="button"
                onClick={() => handleSelectOrg(org.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? "text-white shadow-xs"
                    : "text-neutral-600 hover:text-neutral-950"
                }`}
                style={{
                  backgroundColor: active ? brandColor : undefined,
                }}
              >
                {org.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fila 1: Marca + Vista Previa */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveBrand}
          className="lg:col-span-6 bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-neutral-950">
            Identidad del negocio
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-600">
              Nombre comercial
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-600">
              Descripción corta
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-600">
              Rubro
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BusinessCategory)}
              className="w-full px-3.5 py-2 text-sm border border-neutral-200 rounded-xl bg-white focus:outline-none focus:border-neutral-400"
            >
              <option value="BARBER">Barbería / Estética</option>
              <option value="AGENCY">Estudio / Agencia</option>
              <option value="CLINIC">Consultorio / Salud</option>
              <option value="OTHER">Otro servicio profesional</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-neutral-600">
              Color de acento
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setBrandColor(preset.value)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                    brandColor === preset.value
                      ? "border-neutral-900 bg-neutral-50 text-neutral-950"
                      : "border-neutral-200 text-neutral-600"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: preset.value }}
                  />
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
              style={{ backgroundColor: brandColor }}
            >
              <Sparkles className="w-4 h-4" />
              {isPending ? "Guardando..." : "Guardar identidad"}
            </button>

            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="w-4 h-4" />
                Actualizado
              </span>
            )}
          </div>
        </form>

        <div className="lg:col-span-6 bg-white border border-neutral-200/80 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                Vista previa en vivo
              </span>
              <Link
                href={`/r/${currentOrg.slug}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-neutral-950"
              >
                Abrir /r/{currentOrg.slug}
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-6 rounded-2xl bg-[#FAFAFA] border border-neutral-200/80 space-y-5">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-semibold shadow-xs"
                  style={{ backgroundColor: brandColor }}
                >
                  {(name || "N").charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-semibold text-neutral-950">
                    {name || "Nombre del negocio"}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {tagline || "Tu propuesta de valor o especialidad."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white"
                  style={{ backgroundColor: brandColor }}
                >
                  Reservar 10:30
                </span>
                <span className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white border border-neutral-200 text-neutral-700">
                  11:00
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-neutral-400 mt-4">
            Cualquier ajuste en días, horarios o bloqueos impacta al instante en los turnos disponibles.
          </p>
        </div>
      </div>

      {/* Fila 2: Horarios semanales + Bloqueos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Grilla semanal */}
        <div className="lg:col-span-7 bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-neutral-500" />
            <h2 className="text-sm font-semibold text-neutral-950">
              Horarios de atención semanal
            </h2>
          </div>

          <div className="divide-y divide-neutral-100">
            {DAYS_OF_WEEK.map(({ day, label }) => {
              const rule = currentOrg.availabilities.find(
                (a) => a.dayOfWeek === day
              );
              const isActive = rule?.isActive ?? false;
              const startTime = rule?.startTime ?? "09:00";
              const endTime = rule?.endTime ?? "18:00";

              return (
                <div
                  key={day}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <label className="inline-flex items-center gap-2.5 cursor-pointer min-w-[120px]">
                    <input
                      type="checkbox"
                      checked={isActive}
                      disabled={isPending}
                      onChange={(e) =>
                        handleDayUpdate(day, { isActive: e.target.checked })
                      }
                      className="rounded border-neutral-300 accent-neutral-950 w-4 h-4"
                    />
                    <span
                      className={`text-sm font-medium ${
                        isActive ? "text-neutral-900" : "text-neutral-400"
                      }`}
                    >
                      {label}
                    </span>
                  </label>

                  {isActive ? (
                    <div className="flex items-center gap-2 text-xs">
                      <input
                        type="time"
                        value={startTime}
                        disabled={isPending}
                        onChange={(e) =>
                          handleDayUpdate(day, { startTime: e.target.value })
                        }
                        className="px-2.5 py-1.5 rounded-xl border border-neutral-200 bg-neutral-50 tabular-nums font-medium text-neutral-900"
                      />
                      <span className="text-neutral-400">a</span>
                      <input
                        type="time"
                        value={endTime}
                        disabled={isPending}
                        onChange={(e) =>
                          handleDayUpdate(day, { endTime: e.target.value })
                        }
                        className="px-2.5 py-1.5 rounded-xl border border-neutral-200 bg-neutral-50 tabular-nums font-medium text-neutral-900"
                      />
                    </div>
                  ) : (
                    <span className="text-xs text-neutral-400">Cerrado</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bloqueos manuales */}
        <div className="lg:col-span-5 bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-5 h-fit">
          <div className="flex items-center gap-2">
            <CalendarOff className="w-4 h-4 text-neutral-500" />
            <h2 className="text-sm font-semibold text-neutral-950">
              Bloqueos y feriados
            </h2>
          </div>

          <form onSubmit={handleCreateBlock} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="date"
                required
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
                className="px-3 py-2 text-xs border border-neutral-200 rounded-xl tabular-nums"
              />
              <input
                type="text"
                placeholder="Motivo (ej: Feriado, Almuerzo)"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="px-3 py-2 text-xs border border-neutral-200 rounded-xl"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-neutral-600 cursor-pointer">
              <input
                type="checkbox"
                checked={blockAllDay}
                onChange={(e) => setBlockAllDay(e.target.checked)}
                className="rounded border-neutral-300 accent-neutral-950"
              />
              Bloquear día completo
            </label>

            {!blockAllDay && (
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="time"
                  value={blockStart}
                  onChange={(e) => setBlockStart(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-neutral-200 tabular-nums"
                />
                <span className="text-neutral-400">hasta</span>
                <input
                  type="time"
                  value={blockEnd}
                  onChange={(e) => setBlockEnd(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-neutral-200 tabular-nums"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isPending || !blockDate}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Agregar bloqueo
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-neutral-100">
            {currentOrg.blockedSlots.length === 0 ? (
              <p className="text-xs text-neutral-400 text-center py-3">
                Sin bloqueos activos.
              </p>
            ) : (
              currentOrg.blockedSlots.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-neutral-50 border border-neutral-200/70 text-xs"
                >
                  <div>
                    <p className="font-medium text-neutral-900 tabular-nums">
                      {b.dateStr}{" "}
                      {b.startTime && b.endTime
                        ? `(${b.startTime} - ${b.endTime})`
                        : "(Todo el día)"}
                    </p>
                    {b.reason && (
                      <p className="text-neutral-500 mt-0.5">{b.reason}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(() => {
                        deleteBlockedSlotAction(b.id, currentOrg.slug);
                      })
                    }
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
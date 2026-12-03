"use client";

import { useState, useTransition } from "react";
import { Plus, Clock, Trash2, Power } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import {
  createServiceAction,
  deleteServiceAction,
  toggleServiceActiveAction,
} from "@/actions/services";

export interface ServiceRecord {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: number;
  isActive: boolean;
}

export interface OrganizationServicesData {
  id: string;
  name: string;
  slug: string;
  brandColor: string;
  services: ServiceRecord[];
}

export function ServicesManager({
  organizations,
}: {
  organizations: OrganizationServicesData[];
}) {
  const [selectedOrgId, setSelectedOrgId] = useState(
    organizations[0]?.id ?? ""
  );
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("45");
  const [price, setPrice] = useState("15000");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const currentOrg =
    organizations.find((o) => o.id === selectedOrgId) ?? organizations[0];

  if (!currentOrg) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    startTransition(async () => {
      const res = await createServiceAction({
        organizationId: currentOrg.id,
        slug: currentOrg.slug,
        name,
        description,
        durationMinutes: Number(durationMinutes),
        price: Number(price),
      });

      if (res.error) {
        setErrorMsg(res.error);
        return;
      }

      setName("");
      setDescription("");
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
            Servicios y precios
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Cada duración ajusta automáticamente los bloques disponibles en la agenda.
          </p>
        </div>

        <div className="inline-flex p-1 bg-white border border-neutral-200/80 rounded-2xl">
          {organizations.map((org) => {
            const active = org.id === currentOrg.id;
            return (
              <button
                key={org.id}
                type="button"
                onClick={() => setSelectedOrgId(org.id)}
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Formulario nuevo servicio */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-4 h-fit"
        >
          <h2 className="text-sm font-semibold text-neutral-950">
            Agregar servicio
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-600">
              Nombre del servicio
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Corte + Fade o Sesión Inicial"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-600">
              Descripción breve
            </label>
            <input
              type="text"
              placeholder="Qué incluye este turno..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-600">
                Duración (min)
              </label>
              <input
                type="number"
                min={15}
                max={240}
                step={15}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-neutral-200 rounded-xl tabular-nums focus:outline-none focus:border-neutral-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-600">
                Precio (ARS)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-neutral-200 rounded-xl tabular-nums focus:outline-none focus:border-neutral-400"
              />
            </div>
          </div>

          {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-opacity disabled:opacity-50 cursor-pointer"
            style={{ backgroundColor: currentOrg.brandColor }}
          >
            <Plus className="w-4 h-4" />
            {isPending ? "Guardando..." : "Crear servicio"}
          </button>
        </form>

        {/* Listado de servicios */}
        <div className="lg:col-span-7 bg-white border border-neutral-200/80 rounded-3xl p-6 space-y-3">
          <h2 className="text-sm font-semibold text-neutral-950 mb-2">
            Servicios en {currentOrg.name} ({currentOrg.services.length})
          </h2>

          {currentOrg.services.map((service) => (
            <div
              key={service.id}
              className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                service.isActive
                  ? "border-neutral-200/80 bg-white"
                  : "border-neutral-100 bg-neutral-50/70 opacity-65"
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm text-neutral-950">
                    {service.name}
                  </p>
                  {!service.isActive && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-200/70 text-neutral-600">
                      Pausado
                    </span>
                  )}
                </div>
                {service.description && (
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {service.description}
                  </p>
                )}
                <div className="flex items-center gap-3 mt-2 text-xs text-neutral-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {service.durationMinutes} min
                  </span>
                  <span className="font-semibold tabular-nums text-neutral-900">
                    {formatCurrency(service.price)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(() => {
                      toggleServiceActiveAction(
                        service.id,
                        !service.isActive,
                        currentOrg.slug
                      );
                    })
                  }
                  title={service.isActive ? "Pausar servicio" : "Activar servicio"}
                  className="p-2 rounded-xl border border-neutral-200 text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50 transition-colors cursor-pointer"
                >
                  <Power className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(() => {
                      deleteServiceAction(service.id, currentOrg.slug);
                    })
                  }
                  title="Eliminar servicio"
                  className="p-2 rounded-xl border border-neutral-200 text-neutral-500 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
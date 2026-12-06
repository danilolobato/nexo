import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, CalendarCheck2, Layers, SlidersHorizontal } from "lucide-react";
import { db } from "@/lib/db";
import { getNextSlots } from "@/lib/availability";
import { todayInTimeZone } from "@/lib/utils";
import {
  InteractivePlayground,
  type DemoOrganization,
} from "@/components/landing/interactive-playground";

async function PlaygroundLoader() {
  // Marca este bloque como dependiente de cada visita
  await connection();

  const organizations = await db.organization.findMany({
    include: {
      services: {
        where: { isActive: true },
        orderBy: { price: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  // Hoy según la zona horaria del negocio (no en UTC)
  const todayStr = todayInTimeZone();

  const demoOrgs: DemoOrganization[] = await Promise.all(
    organizations.map(async (org) => {
      const firstService = org.services[0];
      // Primer día con horarios libres (hoy si todavía hay, si no el siguiente)
      const next = firstService
        ? await getNextSlots({
            organizationId: org.id,
            serviceDurationMinutes: firstService.durationMinutes,
          })
        : { dateStr: todayStr, slots: [] };

      return {
        id: org.id,
        name: org.name,
        slug: org.slug,
        tagline: org.tagline,
        category: org.category,
        brandColor: org.brandColor,
        services: org.services,
        initialSlots: next.slots,
        initialDateStr: next.dateStr,
      };
    })
  );

  return <InteractivePlayground organizations={demoOrgs} todayStr={todayStr} />;
}

function PlaygroundSkeleton() {
  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="h-11 w-72 bg-neutral-200/70 rounded-2xl mb-6 animate-pulse" />
      <div className="h-[460px] w-full bg-white border border-neutral-200/80 rounded-3xl p-8 animate-pulse" />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-neutral-900 selection:bg-neutral-900 selection:text-white">
      {/* Navbar limpia */}
      <header className="sticky top-0 z-30 bg-[#FAFAFA]/80 backdrop-blur-md border-b border-neutral-200/70">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-lg">
            <span className="w-7 h-7 rounded-lg bg-neutral-950 text-white flex items-center justify-center text-xs font-bold">
              N
            </span>
            Nexo
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              href="/r/norte-barber"
              className="hidden sm:inline-flex px-3.5 py-2 text-sm text-neutral-600 hover:text-neutral-950 transition-colors"
            >
              Vista Cliente
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-950 text-white text-sm font-medium hover:bg-neutral-800 transition-colors"
            >
              Ir al Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero + Playground */}
      <main className="max-w-6xl mx-auto px-6 pt-14 pb-24">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-neutral-200 text-xs font-medium text-neutral-600 mb-5 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
            Agenda inteligente y operaciones multi-rubro
          </div>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-neutral-950 leading-[1.12]">
            Tus turnos y tu operación, ordenados en un solo lugar.
          </h1>
          <p className="mt-4 text-base sm:text-lg text-neutral-500 leading-relaxed">
            Desde barberías y estudios hasta consultoras: publicá tu página de reservas en segundos y gestioná cada horario sin superposiciones.
          </p>
        </div>

        {/* Simulador interactivo conectado a Neon con Suspense */}
        <Suspense fallback={<PlaygroundSkeleton />}>
          <PlaygroundLoader />
        </Suspense>

        {/* 3 Pilares de producto */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20">
          <div className="bg-white p-6 rounded-3xl border border-neutral-200/80">
            <div className="w-10 h-10 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 mb-4">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <h2 className="font-semibold text-neutral-950">
              Cero solapamientos
            </h2>
            <p className="text-sm text-neutral-500 mt-1.5 leading-relaxed">
              Motor de disponibilidad en servidor que calcula bloques según duración de cada servicio, reglas diarias y bloqueos manuales.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-neutral-200/80">
            <div className="w-10 h-10 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 mb-4">
              <Layers className="w-5 h-5" />
            </div>
            <h2 className="font-semibold text-neutral-950">
              Identidad adaptable
            </h2>
            <p className="text-sm text-neutral-500 mt-1.5 leading-relaxed">
              Cada negocio personaliza su rubro, paleta de acento y catálogo con una URL pública limpia lista para compartir.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-neutral-200/80">
            <div className="w-10 h-10 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 mb-4">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <h2 className="font-semibold text-neutral-950">
              Dashboard ágil
            </h2>
            <p className="text-sm text-neutral-500 mt-1.5 leading-relaxed">
              Controlá el estado de cada cita, métricas del día y acciones rápidas sin pantallas recargadas ni fricción.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { getNextSlots } from "@/lib/availability";
import { todayInTimeZone } from "@/lib/utils";
import { BookingFlow } from "@/components/booking/booking-flow";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const org = await db.organization.findUnique({
    where: { slug },
    select: { name: true, tagline: true },
  });

  if (!org) {
    return {
      title: "Negocio no encontrado",
    };
  }

  return {
    title: `${org.name} | Nexo`,
    description:
      org.tagline ?? `Reservá tu turno online en ${org.name}.`,
  };
}

async function BookingLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  // Este bloque depende de cada visita: la fecha de "hoy" no se congela en el deploy
  await connection();

  const { slug } = await params;

  const organization = await db.organization.findUnique({
    where: { slug },
    include: {
      services: {
        where: { isActive: true },
        orderBy: { price: "asc" },
      },
    },
  });

  if (!organization) {
    notFound();
  }

  const firstService = organization.services[0];

  // Primer día con horarios libres (hoy si todavía hay, si no el siguiente)
  const next = firstService
    ? await getNextSlots({
        organizationId: organization.id,
        serviceDurationMinutes: firstService.durationMinutes,
      })
    : { dateStr: todayInTimeZone(), slots: [] };

  return (
    <BookingFlow
      organization={organization}
      initialDateStr={next.dateStr}
      initialSlots={next.slots}
    />
  );
}

export default function PublicBookingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center text-sm text-neutral-500">
          Cargando disponibilidad...
        </div>
      }
    >
      <BookingLoader params={params} />
    </Suspense>
  );
}
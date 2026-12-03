
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getAvailableSlots } from "@/lib/availability";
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

  const todayStr = new Date().toISOString().split("T")[0];
  const firstService = organization.services[0];

  const initialSlots = firstService
    ? await getAvailableSlots({
        organizationId: organization.id,
        dateStr: todayStr,
        serviceDurationMinutes: firstService.durationMinutes,
      })
    : [];

  return (
    <BookingFlow
      organization={organization}
      initialDateStr={todayStr}
      initialSlots={initialSlots}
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

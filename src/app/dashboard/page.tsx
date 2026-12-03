import { Suspense } from "react";
import { db } from "@/lib/db";
import {
  AgendaBoard,
  type DashboardOrganization,
} from "@/components/dashboard/agenda-board";

export const metadata = {
  title: "Agenda y turnos",
};

async function AgendaLoader() {
  const orgs = await db.organization.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      services: {
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          durationMinutes: true,
          price: true,
        },
      },
      bookings: {
        orderBy: [{ date: "asc" }, { startTime: "asc" }],
        include: {
          service: {
            select: {
              name: true,
              price: true,
              durationMinutes: true,
            },
          },
        },
      },
    },
  });

  const formatted: DashboardOrganization[] = orgs.map((org) => ({
    id: org.id,
    name: org.name,
    slug: org.slug,
    category: org.category,
    brandColor: org.brandColor,
    services: org.services,
    bookings: org.bookings.map((b) => ({
      id: b.id,
      organizationId: b.organizationId,
      clientName: b.clientName,
      clientPhone: b.clientPhone,
      clientEmail: b.clientEmail,
      dateStr: b.date.toISOString().split("T")[0],
      startTime: b.startTime,
      endTime: b.endTime,
      status: b.status,
      notes: b.notes,
      serviceName: b.service.name,
      servicePrice: b.service.price,
      serviceDuration: b.service.durationMinutes,
    })),
  }));

  return <AgendaBoard organizations={formatted} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-8 w-52 bg-neutral-200/70 rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-24 bg-white border border-neutral-200/80 rounded-2xl" />
            <div className="h-24 bg-white border border-neutral-200/80 rounded-2xl" />
            <div className="h-24 bg-white border border-neutral-200/80 rounded-2xl" />
          </div>
          <div className="h-80 bg-white border border-neutral-200/80 rounded-3xl" />
        </div>
      }
    >
      <AgendaLoader />
    </Suspense>
  );
}
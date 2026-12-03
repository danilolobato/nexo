import { Suspense } from "react";
import { db } from "@/lib/db";
import {
  BrandSettings,
  type EditableOrganization,
} from "@/components/dashboard/brand-settings";

export const metadata = {
  title: "Configuración y horarios",
};

async function SettingsLoader() {
  const orgs = await db.organization.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      availabilities: {
        orderBy: { dayOfWeek: "asc" },
      },
      blockedSlots: {
        orderBy: { date: "asc" },
      },
    },
  });

  const formatted: EditableOrganization[] = orgs.map((org) => ({
    id: org.id,
    name: org.name,
    slug: org.slug,
    tagline: org.tagline,
    category: org.category,
    brandColor: org.brandColor,
    availabilities: org.availabilities.map((a) => ({
      dayOfWeek: a.dayOfWeek,
      startTime: a.startTime,
      endTime: a.endTime,
      isActive: a.isActive,
    })),
    blockedSlots: org.blockedSlots.map((b) => ({
      id: b.id,
      dateStr: b.date.toISOString().split("T")[0],
      startTime: b.startTime,
      endTime: b.endTime,
      reason: b.reason,
    })),
  }));

  return <BrandSettings organizations={formatted} />;
}

export default function ConfiguracionPage() {
  return (
    <Suspense
      fallback={
        <div className="h-80 bg-white border border-neutral-200/80 rounded-3xl animate-pulse" />
      }
    >
      <SettingsLoader />
    </Suspense>
  );
}
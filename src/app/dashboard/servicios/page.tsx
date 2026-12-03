import { Suspense } from "react";
import { db } from "@/lib/db";
import { ServicesManager } from "@/components/dashboard/services-manager";

export const metadata = {
  title: "Servicios y precios",
};

async function ServicesLoader() {
  const orgs = await db.organization.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      services: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return <ServicesManager organizations={orgs} />;
}

export default function ServiciosPage() {
  return (
    <Suspense
      fallback={
        <div className="h-80 bg-white border border-neutral-200/80 rounded-3xl animate-pulse" />
      }
    >
      <ServicesLoader />
    </Suspense>
  );
}
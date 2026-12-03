import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Limpiar datos previos de demo
  await prisma.booking.deleteMany();
  await prisma.blockedSlot.deleteMany();
  await prisma.availability.deleteMany();
  await prisma.service.deleteMany();
  await prisma.organization.deleteMany();

  // 1. Organización Barbería
  const barber = await prisma.organization.create({
    data: {
      name: "Norte Barber Club",
      slug: "norte-barber",
      tagline: "Cortes de precisión, perfilado y ritual clásico.",
      category: "BARBER",
      brandColor: "#D97706", // Ámbar cálido
      ownerId: "demo-owner-barber",
      services: {
        create: [
          {
            name: "Corte Clásico / Fade",
            description: "Asesoramiento, corte a tijera y máquina, lavado y styling.",
            durationMinutes: 45,
            price: 12000,
          },
          {
            name: "Corte + Barba Completa",
            description: "Corte integral más perfilado de barba con toalla caliente.",
            durationMinutes: 60,
            price: 16500,
          },
          {
            name: "Perfilado de Barba",
            description: "Definición a navaja, hidratación con aceites y bálsamo.",
            durationMinutes: 30,
            price: 8000,
          },
        ],
      },
      availabilities: {
        create: [1, 2, 3, 4, 5, 6].map((day) => ({
          dayOfWeek: day,
          startTime: "10:00",
          endTime: "20:00",
          isActive: true,
        })),
      },
    },
    include: { services: true },
  });

  // 2. Organización Estudio / Empresa
  const agency = await prisma.organization.create({
    data: {
      name: "Estudio Vértice",
      slug: "estudio-vertice",
      tagline: "Consultoría estratégica, diseño de producto y auditorías UX.",
      category: "AGENCY",
      brandColor: "#2563EB", // Azul cobalto limpio
      ownerId: "demo-owner-agency",
      services: {
        create: [
          {
            name: "Sesión de Diagnóstico",
            description: "Revisión inicial de objetivos, métricas y cuello de botella.",
            durationMinutes: 30,
            price: 25000,
          },
          {
            name: "Auditoría UX / Producto",
            description: "Análisis profundo de flujos, conversión y arquitectura.",
            durationMinutes: 60,
            price: 48000,
          },
          {
            name: "Mentoría Ejecutiva 1:1",
            description: "Planificación trimestral y hoja de ruta técnica.",
            durationMinutes: 45,
            price: 35000,
          },
        ],
      },
      availabilities: {
        create: [1, 2, 3, 4, 5].map((day) => ({
          dayOfWeek: day,
          startTime: "09:00",
          endTime: "18:00",
          isActive: true,
        })),
      },
    },
    include: { services: true },
  });

  // Turnos de ejemplo para hoy y mañana
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const todayDate = new Date(`${todayStr}T00:00:00.000Z`);

  await prisma.booking.createMany({
    data: [
      {
        organizationId: barber.id,
        serviceId: barber.services[0].id,
        clientName: "Mateo Ferreyra",
        clientPhone: "+54 9 11 4521-8890",
        clientEmail: "mateo.f@email.com",
        date: todayDate,
        startTime: "11:00",
        endTime: "11:45",
        status: "CONFIRMED",
        notes: "Degradé bajo, prefiere tijera arriba.",
      },
      {
        organizationId: barber.id,
        serviceId: barber.services[1].id,
        clientName: "Lucas Pereyra",
        clientPhone: "+54 9 11 6332-1044",
        date: todayDate,
        startTime: "14:00",
        endTime: "15:00",
        status: "PENDING",
      },
      {
        organizationId: agency.id,
        serviceId: agency.services[1].id,
        clientName: "Sofía Méndez (Kova Labs)",
        clientPhone: "+54 9 11 5890-2211",
        clientEmail: "sofia@kovalabs.io",
        date: todayDate,
        startTime: "10:00",
        endTime: "11:00",
        status: "CONFIRMED",
        notes: "Revisar flujo de onboarding.",
      },
    ],
  });

  console.log("Seed ejecutado correctamente.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
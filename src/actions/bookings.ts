"use server";

import { revalidatePath } from "next/cache";
import { BookingStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { getAvailableSlots } from "@/lib/availability";
import { minutesToTime, timeToMinutes } from "@/lib/utils";

export async function fetchAvailableSlotsAction(
  organizationId: string,
  dateStr: string,
  serviceDurationMinutes: number
) {
  return getAvailableSlots({
    organizationId,
    dateStr,
    serviceDurationMinutes,
  });
}

export async function createBookingAction(input: {
  organizationId: string;
  slug: string;
  serviceId: string;
  dateStr: string;
  startTime: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  notes?: string;
}) {
  const {
    organizationId,
    slug,
    serviceId,
    dateStr,
    startTime,
    clientName,
    clientPhone,
    clientEmail,
    notes,
  } = input;

  if (!clientName.trim() || !clientPhone.trim()) {
    return { error: "Por favor completá tu nombre y teléfono." };
  }

  const service = await db.service.findUnique({
    where: { id: serviceId },
  });

  if (!service || !service.isActive) {
    return { error: "El servicio seleccionado no está disponible." };
  }

  // Re-validar disponibilidad en el servidor antes de guardar
  const slots = await getAvailableSlots({
    organizationId,
    dateStr,
    serviceDurationMinutes: service.durationMinutes,
  });

  const chosenSlot = slots.find((s) => s.startTime === startTime && s.available);
  if (!chosenSlot) {
    return {
      error: "Ese horario acaba de ocuparse. Por favor elegí otro disponible.",
    };
  }

  const endTime = minutesToTime(
    timeToMinutes(startTime) + service.durationMinutes
  );
  const targetDate = new Date(`${dateStr}T00:00:00.000Z`);

  const booking = await db.booking.create({
    data: {
      organizationId,
      serviceId,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientEmail: clientEmail?.trim() || null,
      date: targetDate,
      startTime,
      endTime,
      status: "CONFIRMED",
      notes: notes?.trim() || null,
    },
  });

  revalidatePath(`/r/${slug}`);
  revalidatePath("/dashboard");
  revalidatePath("/");

  return { success: true, bookingId: booking.id };
}

export async function updateBookingStatusAction(
  bookingId: string,
  status: BookingStatus
) {
  await db.booking.update({
    where: { id: bookingId },
    data: { status },
  });

  revalidatePath("/dashboard");
  return { success: true };
}
"use server";

import { revalidatePath } from "next/cache";
import { BookingStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { getAvailableSlots, getNextSlots } from "@/lib/availability";
import {
  currentMinutesInTimeZone,
  minutesToTime,
  timeToMinutes,
  todayInTimeZone,
} from "@/lib/utils";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isValidDate = (dateStr: string) =>
  DATE_RE.test(dateStr) &&
  !Number.isNaN(new Date(`${dateStr}T00:00:00.000Z`).getTime());

export async function fetchAvailableSlotsAction(
  organizationId: string,
  dateStr: string,
  serviceDurationMinutes: number
) {
  if (!isValidDate(dateStr)) return [];

  return getAvailableSlots({
    organizationId,
    dateStr,
    serviceDurationMinutes,
  });
}

export async function fetchNextSlotsAction(
  organizationId: string,
  serviceDurationMinutes: number,
  fromDateStr?: string
) {
  const from =
    fromDateStr && isValidDate(fromDateStr) ? fromDateStr : undefined;

  return getNextSlots({
    organizationId,
    serviceDurationMinutes,
    fromDateStr: from,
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

  if (!isValidDate(dateStr) || !TIME_RE.test(startTime)) {
    return { error: "La fecha o el horario no son válidos." };
  }

  // Fechas y horarios pasados, según la hora de Argentina
  const today = todayInTimeZone();
  if (dateStr < today) {
    return { error: "No se pueden reservar turnos en fechas pasadas." };
  }
  if (
    dateStr === today &&
    timeToMinutes(startTime) <= currentMinutesInTimeZone()
  ) {
    return { error: "Ese horario ya pasó. Elegí uno más tarde." };
  }

  const service = await db.service.findUnique({
    where: { id: serviceId },
  });

  if (
    !service ||
    !service.isActive ||
    service.organizationId !== organizationId
  ) {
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
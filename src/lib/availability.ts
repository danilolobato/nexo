import { db } from "./db";
import { minutesToTime, timeToMinutes } from "./utils";

export interface TimeSlot {
  startTime: string;
  endTime: string;
  available: boolean;
}

export async function getAvailableSlots(params: {
  organizationId: string;
  dateStr: string; // Formato "YYYY-MM-DD"
  serviceDurationMinutes: number;
  intervalMinutes?: number;
}): Promise<TimeSlot[]> {
  const {
    organizationId,
    dateStr,
    serviceDurationMinutes,
    intervalMinutes = 30,
  } = params;

  const targetDate = new Date(`${dateStr}T00:00:00.000Z`);
  const dayOfWeek = targetDate.getUTCDay();

  // 1. Buscar regla de atención para ese día de la semana
  const availability = await db.availability.findUnique({
    where: {
      organizationId_dayOfWeek: {
        organizationId,
        dayOfWeek,
      },
    },
  });

  if (!availability || !availability.isActive) {
    return [];
  }

  // 2. Verificar bloqueos en esa fecha
  const blockedSlots = await db.blockedSlot.findMany({
    where: {
      organizationId,
      date: targetDate,
    },
  });

  // Si hay un bloqueo de día completo (startTime es null), no hay turnos
  if (blockedSlots.some((b) => !b.startTime || !b.endTime)) {
    return [];
  }

  // 3. Traer reservas activas de ese día (excluimos las canceladas)
  const existingBookings = await db.booking.findMany({
    where: {
      organizationId,
      date: targetDate,
      status: {
        in: ["PENDING", "CONFIRMED", "COMPLETED"],
      },
    },
    select: {
      startTime: true,
      endTime: true,
    },
  });

  const openMinutes = timeToMinutes(availability.startTime);
  const closeMinutes = timeToMinutes(availability.endTime);
  const slots: TimeSlot[] = [];

  for (
    let current = openMinutes;
    current + serviceDurationMinutes <= closeMinutes;
    current += intervalMinutes
  ) {
    const slotStart = current;
    const slotEnd = current + serviceDurationMinutes;

    // Verificar colisión con reservas existentes
    const overlapsBooking = existingBookings.some((b) => {
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime);
      return slotStart < bEnd && slotEnd > bStart;
    });

    // Verificar colisión con bloqueos parciales
    const overlapsBlock = blockedSlots.some((b) => {
      if (!b.startTime || !b.endTime) return false;
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime);
      return slotStart < bEnd && slotEnd > bStart;
    });

    slots.push({
      startTime: minutesToTime(slotStart),
      endTime: minutesToTime(slotEnd),
      available: !overlapsBooking && !overlapsBlock,
    });
  }

  return slots;
}
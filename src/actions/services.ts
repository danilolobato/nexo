"use server";

import { revalidatePath } from "next/cache";
import { BusinessCategory } from "@prisma/client";
import { db } from "@/lib/db";

export async function createServiceAction(input: {
  organizationId: string;
  slug: string;
  name: string;
  description?: string;
  durationMinutes: number;
  price: number;
}) {
  const { organizationId, slug, name, description, durationMinutes, price } =
    input;

  if (!name.trim() || durationMinutes <= 0 || price < 0) {
    return { error: "Completá nombre, duración válida y precio." };
  }

  await db.service.create({
    data: {
      organizationId,
      name: name.trim(),
      description: description?.trim() || null,
      durationMinutes: Number(durationMinutes),
      price: Number(price),
      isActive: true,
    },
  });

  revalidatePath("/dashboard/servicios");
  revalidatePath(`/r/${slug}`);
  revalidatePath("/");

  return { success: true };
}

export async function toggleServiceActiveAction(
  serviceId: string,
  isActive: boolean,
  slug: string
) {
  await db.service.update({
    where: { id: serviceId },
    data: { isActive },
  });

  revalidatePath("/dashboard/servicios");
  revalidatePath(`/r/${slug}`);
  revalidatePath("/");

  return { success: true };
}

export async function deleteServiceAction(serviceId: string, slug: string) {
  await db.service.delete({
    where: { id: serviceId },
  });

  revalidatePath("/dashboard/servicios");
  revalidatePath(`/r/${slug}`);
  revalidatePath("/");

  return { success: true };
}

export async function updateOrganizationAction(input: {
  organizationId: string;
  currentSlug: string;
  name: string;
  tagline?: string;
  category: BusinessCategory;
  brandColor: string;
}) {
  const {
    organizationId,
    currentSlug,
    name,
    tagline,
    category,
    brandColor,
  } = input;

  if (!name.trim()) {
    return { error: "El nombre del negocio no puede estar vacío." };
  }

  await db.organization.update({
    where: { id: organizationId },
    data: {
      name: name.trim(),
      tagline: tagline?.trim() || null,
      category,
      brandColor,
    },
  });

  revalidatePath("/dashboard/configuracion");
  revalidatePath("/dashboard");
  revalidatePath(`/r/${currentSlug}`);
  revalidatePath("/");

  return { success: true };
}

export async function upsertAvailabilityAction(input: {
  organizationId: string;
  slug: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}) {
  const { organizationId, slug, dayOfWeek, startTime, endTime, isActive } =
    input;

  await db.availability.upsert({
    where: {
      organizationId_dayOfWeek: {
        organizationId,
        dayOfWeek,
      },
    },
    update: {
      startTime,
      endTime,
      isActive,
    },
    create: {
      organizationId,
      dayOfWeek,
      startTime,
      endTime,
      isActive,
    },
  });

  revalidatePath("/dashboard/configuracion");
  revalidatePath(`/r/${slug}`);
  revalidatePath("/");

  return { success: true };
}

export async function createBlockedSlotAction(input: {
  organizationId: string;
  slug: string;
  dateStr: string;
  startTime?: string;
  endTime?: string;
  reason?: string;
}) {
  const { organizationId, slug, dateStr, startTime, endTime, reason } = input;

  if (!dateStr) {
    return { error: "Seleccioná una fecha válida para bloquear." };
  }

  const targetDate = new Date(`${dateStr}T00:00:00.000Z`);

  await db.blockedSlot.create({
    data: {
      organizationId,
      date: targetDate,
      startTime: startTime?.trim() || null,
      endTime: endTime?.trim() || null,
      reason: reason?.trim() || "Bloqueo manual",
    },
  });

  revalidatePath("/dashboard/configuracion");
  revalidatePath(`/r/${slug}`);
  revalidatePath("/");

  return { success: true };
}

export async function deleteBlockedSlotAction(
  blockedSlotId: string,
  slug: string
) {
  await db.blockedSlot.delete({
    where: { id: blockedSlotId },
  });

  revalidatePath("/dashboard/configuracion");
  revalidatePath(`/r/${slug}`);
  revalidatePath("/");

  return { success: true };
}
import { and } from "@prisma/orm-postgres/orm-client";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { AppError } from "../../errors/AppError.js";
import type { PlainRow } from "../../utils/plainRow.js";
import type { CreateSportInput, UpdateSportInput } from "./sport.validation.js";

const sportFields = ["id", "name", "iconUrl", "sortOrder", "isActive"] as const;
type Sport = PlainRow<Pick<Models.public_Sport, (typeof sportFields)[number]>>;

export async function listSports(includeInactive = false): Promise<Sport[]> {
  const sports = db.orm.public.Sport
    .where({ deletedAt: null })
    .select(...sportFields)
    .orderBy([(sport) => sport.sortOrder.asc(), (sport) => sport.name.asc()]);

  return includeInactive ? sports.all() : sports.where({ isActive: true }).all();
}

export async function createSport(input: CreateSportInput, createdById: string): Promise<Sport> {
  const fields = {
    iconUrl: input.iconUrl ?? null,
    sortOrder: input.sortOrder ?? 0,
    createdById,
  };

  // Names are unique, so adding a deleted sport again restores its row and keeps its bookings linked.
  const restored = await db.orm.public.Sport
    .where((sport) => and(sport.name.eq(input.name), sport.deletedAt.isNotNull()))
    .select(...sportFields)
    .updateFirst({ ...fields, isActive: true, deletedAt: null });

  return restored ?? db.orm.public.Sport.select(...sportFields).create({ name: input.name, ...fields });
}

export async function updateSport(id: string, input: UpdateSportInput): Promise<Sport> {
  const { name, iconUrl, sortOrder, isActive } = input;
  const changes: Partial<Omit<Sport, "id">> = {};
  if (name !== undefined) changes.name = name;
  if (iconUrl !== undefined) changes.iconUrl = iconUrl;
  if (sortOrder !== undefined) changes.sortOrder = sortOrder;
  if (isActive !== undefined) changes.isActive = isActive;

  const sport = await db.orm.public.Sport
    .where({ id, deletedAt: null })
    .select(...sportFields)
    .updateFirst(changes);

  if (!sport) {
    throw new AppError(StatusCodes.NOT_FOUND, "SPORT_NOT_FOUND", "Sport not found.");
  }

  return sport;
}

export async function deleteSport(id: string): Promise<void> {
  const sport = await db.orm.public.Sport
    .where({ id, deletedAt: null })
    .select("id")
    .updateFirst({ deletedAt: new Date() });

  if (!sport) {
    throw new AppError(StatusCodes.NOT_FOUND, "SPORT_NOT_FOUND", "Sport not found.");
  }
}

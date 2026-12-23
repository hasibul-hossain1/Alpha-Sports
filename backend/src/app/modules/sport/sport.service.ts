import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { AppError } from "../../errors/AppError.js";
import type { CreateSportInput, UpdateSportInput } from "./sport.validation.js";

const sportFields = ["id", "name", "iconUrl", "sortOrder", "isActive"] as const;
type Sport = Pick<Models.public_Sport, (typeof sportFields)[number]>;

export async function listSports(includeInactive = false): Promise<Sport[]> {
  const sports = db.orm.public.Sport
    .select(...sportFields)
    .orderBy([(sport) => sport.sortOrder.asc(), (sport) => sport.name.asc()]);

  return includeInactive ? sports.all() : sports.where({ isActive: true }).all();
}

export async function createSport(input: CreateSportInput, createdById: string): Promise<Sport> {
  return db.orm.public.Sport.select(...sportFields).create({
    name: input.name,
    iconUrl: input.iconUrl ?? null,
    ...(input.sortOrder === undefined ? {} : { sortOrder: input.sortOrder }),
    createdById,
  });
}

export async function updateSport(id: string, input: UpdateSportInput): Promise<Sport> {
  const { name, iconUrl, sortOrder, isActive } = input;
  const changes: Partial<Omit<Sport, "id">> = {};
  if (name !== undefined) changes.name = name;
  if (iconUrl !== undefined) changes.iconUrl = iconUrl;
  if (sortOrder !== undefined) changes.sortOrder = sortOrder;
  if (isActive !== undefined) changes.isActive = isActive;

  const sport = await db.orm.public.Sport
    .where({ id })
    .select(...sportFields)
    .updateFirst(changes);

  if (!sport) {
    throw new AppError(StatusCodes.NOT_FOUND, "SPORT_NOT_FOUND", "Sport not found.");
  }

  return sport;
}

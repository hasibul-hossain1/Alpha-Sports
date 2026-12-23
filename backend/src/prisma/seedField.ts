import { z } from "zod";
import { timeSchema } from "../app/modules/slot/slot.validation.js";
import { db } from "./db.js";

const fieldEnv = z.object({
  FIELD_NAME: z.string().trim().min(1).max(255),
  FIELD_OPEN_TIME: timeSchema,
  FIELD_CLOSE_TIME: timeSchema,
});

async function seedField(): Promise<void> {
  const env = fieldEnv.parse(process.env);

  // The business has exactly one field.
  if (await db.orm.public.Field.select("id").first()) {
    console.log("Field already exists. Nothing changed.");
    return;
  }

  await db.orm.public.Field.select("id").create({
    name: env.FIELD_NAME,
    openTime: env.FIELD_OPEN_TIME,
    closeTime: env.FIELD_CLOSE_TIME,
  });
  console.log("Field created.");
}

try {
  await seedField();
} catch (error) {
  if (error instanceof z.ZodError) {
    for (const issue of error.issues) {
      console.error(`${issue.path.join(".")}: ${issue.message}`);
    }
  } else {
    console.error("Field seed failed:", error instanceof Error ? error.message : error);
  }
  process.exitCode = 1;
} finally {
  await db.close();
}

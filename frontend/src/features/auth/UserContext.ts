import { createContext, useContext } from "react";
import type { User } from "./types";

export const UserContext = createContext<User | null>(null);

// The signed-in user. Every dashboard page has one, because the layout waits for it.
export function useUser(): User {
  const user = useContext(UserContext);
  if (!user) throw new Error("useUser only works inside the dashboard.");
  return user;
}

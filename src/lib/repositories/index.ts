import { isFirebaseConfigured } from "@/lib/firebase/config";
import { firebaseRepository } from "@/lib/repositories/firebaseRepository";
import { localMockRepository } from "@/lib/repositories/localMockRepository";
import type { SchedulingRepository } from "@/lib/repositories/types";

export type DataMode = "firebase" | "local-demo";

export function getDataMode(): DataMode {
  return isFirebaseConfigured() ? "firebase" : "local-demo";
}

export function getRepository(): SchedulingRepository {
  return getDataMode() === "firebase" ? firebaseRepository : localMockRepository;
}

export { RepositoryError } from "@/lib/repositories/types";
export type {
  RepositoryErrorCode,
  SchedulingRepository,
} from "@/lib/repositories/types";

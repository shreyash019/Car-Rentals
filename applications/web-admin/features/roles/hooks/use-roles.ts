import { toRolesView } from "@car-rentals/core";
import { useSession } from "@/features/auth";

/** Who does what, with the reader's own role first. */
export function useRoles() {
  const { user, isLoading } = useSession();
  return { isLoading, roles: toRolesView(user?.role) };
}

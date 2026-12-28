"use client";

import { createSessionHooks } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

export const { useSession, useSetSession, useLogout, useWrongAccount } = createSessionHooks(services.session);

"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Menú, pie y chat del sitio: no se muestran en el panel del spa. */
export function PublicOnly({ children }: { children: ReactNode }) {
  return usePathname().startsWith("/panel") ? null : children;
}

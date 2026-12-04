import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * À utiliser à la place de next/link et next/navigation : les liens gardent la
 * langue courante (/liste en français, /en/liste en anglais, /ar/liste en arabe).
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);

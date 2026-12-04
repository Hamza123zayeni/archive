import { redirect } from "@/src/i18n/navigation";

/**
 * L'ancien « Atelier 3D » est remplacé par la visite 3D du hall :
 * /musee mène directement à /musee/visite, dans la langue du visiteur.
 */
export default async function MuseePage({ params }: PageProps<"/[locale]/musee">) {
  const { locale } = await params;
  redirect({ href: "/musee/visite", locale });
}

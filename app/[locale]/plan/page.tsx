import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";
import SiteHeader from "@/src/layout/SiteHeader";
import RoomGlyph from "@/src/site/RoomGlyph";
import { getRoomHref, museumRooms } from "@/src/site/rooms";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Map");
  return { title: `${t("title")} · Archive 2046` };
}

/** Plan du musée : les sept salles, et comment y entrer. */
export default async function MapPage() {
  const t = await getTranslations("Map");
  const tr = await getTranslations("Rooms");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-14">
        <h1 className="text-5xl leading-tight md:text-6xl">{t("title")}</h1>
        <p className="mt-4 max-w-[68ch] text-lg leading-relaxed text-muted">{t("intro")}</p>

        <ul className="mt-12 grid gap-px overflow-hidden rounded border border-text/15 bg-text/15 sm:grid-cols-2 lg:grid-cols-3">
          {museumRooms.map((room) => {
            const href = getRoomHref(room);
            return (
              <li key={room.id} className="flex flex-col gap-4 bg-bg p-6">
                <RoomGlyph id={room.id} className="size-12 text-accent2" />
                <h2 className="text-2xl leading-tight">{tr(`${room.id}.name`)}</h2>
                <p className="text-base leading-relaxed text-muted">{tr(`${room.id}.theme`)}</p>
                <p className="mt-auto pt-2">
                  {href ? (
                    <Link
                      href={href}
                      className="inline-flex min-h-11 items-center text-base text-accent underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {t("enter")}
                      <span className="sr-only"> : {tr(`${room.id}.name`)}</span>
                    </Link>
                  ) : (
                    <span className="text-base text-muted">{t("soon")}</span>
                  )}
                </p>
              </li>
            );
          })}
        </ul>

        <p className="mt-10 text-base text-muted">
          {t("noThreeD")}{" "}
          <Link href="/liste" className="text-accent underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-accent">
            {t("hallLink")}
          </Link>
        </p>
      </main>
    </>
  );
}

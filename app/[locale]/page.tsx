import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { getExhibitions, isMuseum3DReady } from "@/src/data";
import { Link } from "@/src/i18n/navigation";
import SiteHeader from "@/src/layout/SiteHeader";
import Image from "next/image";
import echoPortrait from "@/public/images/echo/echo-portrait.webp";
import EchoVoice from "@/src/home/EchoVoice";
import ArrivalGate from "@/src/home/ArrivalGate";
import RoomGlyph from "@/src/site/RoomGlyph";
import { getRoomHref, museumRooms } from "@/src/site/rooms";
import "@/src/home/home.css";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

/**
 * Accueil : l'arrivée en 2046. Écho se présente, puis le visiteur choisit
 * la visite guidée ou l'exploration libre (il peut changer à tout moment).
 * Environnement sombre pour l'arrivée, papier clair pour la lecture.
 */
export default async function Home() {
  const t = await getTranslations("Home");
  const te = await getTranslations("Echo");
  const tr = await getTranslations("Rooms");
  const realCount = getExhibitions().length;
  const museum3DReady = isMuseum3DReady();
  const dialogue = te.raw("arrival") as string[];

  return (
    <ArrivalGate>
    <div className="cyano-sky flex flex-1 flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        {/* Arrivée en 2046 : Écho parle la première. */}
        <section aria-labelledby="titre-accueil" className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 pt-10 pb-24 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:pt-16">
          <figure className="mx-auto w-full max-w-xs md:max-w-sm">
            <Image
              src={echoPortrait}
              alt={te("portraitAlt")}
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 768px) 24rem, 20rem"
              className="develop h-auto w-full rounded-sm"
            />
            <figcaption className="mt-4 border-t border-text/20 pt-3">
              <span className="block font-display text-2xl">Écho</span>
              <span className="block text-base text-muted">{te("role")}</span>
            </figcaption>
          </figure>

          <div>
            <h1 id="titre-accueil" tabIndex={-1} className="font-sans text-lg text-muted outline-none">
              <span className="font-display text-2xl text-text">Archive 2046</span>
              <span className="mt-1 block">{t("lead")}</span>
            </h1>

            <h2 className="sr-only">{te("dialogueLabel")}</h2>
            <div className="dialogue mt-8 flex flex-col gap-3 font-display text-2xl leading-snug md:text-[1.75rem]">
              {dialogue.map((line, i) => (
                <p key={i} style={{ "--i": i } as CSSProperties} className={i === 1 ? "text-4xl md:text-5xl" : undefined}>
                  {line}
                </p>
              ))}
            </div>

            <div className="mt-8">
              <EchoVoice text={dialogue.join(" ")} />
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/visites"
                className={`inline-flex min-h-14 items-center rounded bg-accent px-8 text-lg font-bold text-bg transition-colors hover:bg-text ${focus}`}
              >
                {t("begin")}
              </Link>
              <Link
                href="/liste"
                className={`inline-flex min-h-14 items-center rounded border border-text/50 px-8 text-lg transition-colors hover:border-accent hover:text-accent ${focus}`}
              >
                {t("free")}
              </Link>
            </div>
            <p className="mt-5 text-base text-muted">
              {t("switchAnytime")}
              {museum3DReady && (
                <>
                  {" "}
                  <Link href="/musee" className={`text-accent underline underline-offset-4 hover:no-underline ${focus}`}>
                    {t("visit3d")}
                  </Link>
                </>
              )}
            </p>
          </div>
        </section>

      {/* Ce que garde l'archive : les sept salles, sur papier. */}
      <section aria-labelledby="titre-salles" className="theme-paper paper-grain">
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <h2 id="titre-salles" className="text-5xl leading-tight">{t("roomsTitle")}</h2>
          <p className="mt-4 max-w-[68ch] text-lg leading-relaxed text-muted">
            {t("roomsIntro", { real: realCount, future: 12, rooms: museumRooms.length })}
          </p>

          <ul className="mt-12 grid gap-x-10 gap-y-2 md:grid-cols-2">
            {museumRooms.map((room) => {
              const href = getRoomHref(room);
              const content = (
                <>
                  <RoomGlyph id={room.id} className="size-10 shrink-0 text-wash" />
                  <span className="flex flex-col">
                    <span className="font-display text-2xl leading-tight">{tr(`${room.id}.name`)}</span>
                    <span className="text-base text-muted">{tr(`${room.id}.theme`)}</span>
                    {!href && <span className="mt-1 text-sm text-muted">{t("roomSoon")}</span>}
                  </span>
                </>
              );
              return (
                <li key={room.id} className="border-t border-text/20">
                  {href ? (
                    <Link href={href} className={`flex items-start gap-4 py-5 transition-colors hover:text-accent ${focus}`}>
                      {content}
                    </Link>
                  ) : (
                    <div className="flex items-start gap-4 py-5">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>

          <Link
            href="/plan"
            className={`mt-10 inline-flex min-h-11 items-center rounded border border-text px-6 text-base font-bold transition-colors hover:bg-text hover:text-bg ${focus}`}
          >
            {t("mapLink")}
          </Link>
        </div>
      </section>

      {/* Le temps et les liens : chronologie et effet d'entraînement. */}
      <section aria-label={t("timeAndLinks")} className="cyano-sky">
        <div className="mx-auto grid w-full max-w-6xl gap-16 px-6 py-20 md:grid-cols-2">
          <div>
            <h2 className="text-4xl">{t("timelineTitle")}</h2>
            {/* Frise : les années gardent leur ordre, même en arabe. */}
            <div dir="ltr" aria-hidden="true" className="mt-10">
              <div className="relative h-px bg-text/40">
                <span className="absolute left-[50%] -top-1.5 size-3 -translate-x-1/2 rounded-full bg-accent" />
                <span className="absolute left-[50%] right-0 top-0 h-px border-t border-dashed border-wash bg-bg" />
              </div>
              <div className="mt-4 flex justify-between font-display text-3xl tabular-nums">
                <span>2006</span>
                <span className="text-accent">2026</span>
                <span className="text-wash">2046</span>
              </div>
            </div>
            <p className="mt-6 text-lg leading-relaxed text-muted">{t("timelineText")}</p>
            <Link href="/chronologie" className={`mt-4 inline-flex min-h-11 items-center text-lg text-accent underline underline-offset-4 hover:no-underline ${focus}`}>
              {t("timelineLink")}
            </Link>
          </div>

          <div>
            <h2 className="text-4xl">{t("rippleTitle")}</h2>
            <svg aria-hidden="true" viewBox="0 0 240 60" className="mt-8 h-14 w-auto text-wash">
              {[10, 24, 40, 58].map((r, i) => (
                <circle key={r} cx="30" cy="30" r={r} fill="none" stroke="currentColor" strokeOpacity={1 - i * 0.22} />
              ))}
              <circle cx="30" cy="30" r="4" fill="var(--color-gold)" />
            </svg>
            <p className="mt-6 text-lg leading-relaxed text-muted">{t("rippleText")}</p>
            <Link href="/ripple" className={`mt-4 inline-flex min-h-11 items-center text-lg text-accent underline underline-offset-4 hover:no-underline ${focus}`}>
              {t("rippleLink")}
            </Link>
          </div>
        </div>
      </section>

      {/* La dernière question. */}
      <section aria-labelledby="titre-question" className="theme-paper paper-grain">
        <div className="mx-auto w-full max-w-4xl px-6 py-24 text-center">
          <h2 id="titre-question" className="text-lg text-muted">{t("questionLabel")}</h2>
          <p className="mt-6 font-display text-[clamp(1.75rem,4vw,3rem)] leading-tight">{t("question")}</p>
          <Link
            href="/reflexion"
            className={`mt-10 inline-flex min-h-11 items-center rounded bg-text px-8 text-lg font-bold text-bg transition-colors hover:bg-accent ${focus}`}
          >
            {t("questionLink")}
          </Link>
        </div>
      </section>
      </main>
    </div>
    </ArrivalGate>
  );
}

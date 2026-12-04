import { getTranslations } from "next-intl/server";
import { getExhibitions, isMuseum3DReady } from "@/src/data";
import { Link } from "@/src/i18n/navigation";
import SiteHeader from "@/src/layout/SiteHeader";
import EchoPortrait from "@/src/home/EchoPortrait";
import EchoVoice from "@/src/home/EchoVoice";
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
  const echoText = te("intro");

  return (
    <div className="cyano-sky flex flex-1 flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col">
      {/* Arrivée */}
      <div>

        <section aria-labelledby="titre-accueil" className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 pt-12 pb-20 md:grid-cols-[1.15fr_1fr] md:pt-20">
          <div>
            <p className="text-lg text-muted">{t("arrival")}</p>
            <h1 id="titre-accueil" className="mt-4 text-[clamp(3.5rem,11vw,8.5rem)] leading-[0.95]">
              Archive <span className="tabular-nums">2046</span>
            </h1>
            <p className="mt-6 max-w-[34ch] text-xl leading-relaxed">{t("lead")}</p>
            <p className="mt-8 flex flex-col gap-1 font-display text-2xl leading-snug text-muted md:text-3xl">
              <span>{t("motto1")}</span>
              <span>{t("motto2")}</span>
              <span className="text-text">{t("motto3")}</span>
            </p>
          </div>

          <figure className="mx-auto w-full max-w-sm">
            <EchoPortrait label={te("portraitAlt")} className="develop h-auto w-full" />
            <figcaption className="mt-4 border-t border-text/20 pt-3">
              <span className="block font-display text-2xl">Écho</span>
              <span className="block text-base text-muted">{te("role")}</span>
            </figcaption>
          </figure>
        </section>

        {/* Écho parle, puis le choix du mode de visite. */}
        <section aria-labelledby="titre-echo" className="mx-auto w-full max-w-6xl px-6 pb-24">
          <div className="max-w-3xl rounded border border-text/20 bg-surface/60 p-6 md:p-8">
            <h2 id="titre-echo" className="text-3xl">{te("title")}</h2>
            <p className="mt-4 max-w-[68ch] text-lg leading-relaxed">{echoText}</p>
            <div className="mt-6">
              <EchoVoice text={echoText} />
            </div>
          </div>

          <h2 className="mt-16 text-4xl">{t("modesTitle")}</h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            <li>
              <Link
                href="/visites"
                className={`group flex h-full flex-col gap-3 rounded border border-accent bg-accent p-6 text-bg transition-colors hover:bg-text md:p-8 ${focus}`}
              >
                <span className="font-display text-3xl">{t("guided")}</span>
                <span className="text-lg leading-relaxed">{t("guidedText")}</span>
              </Link>
            </li>
            <li>
              <Link
                href="/liste"
                className={`flex h-full flex-col gap-3 rounded border border-text/40 p-6 transition-colors hover:border-accent md:p-8 ${focus}`}
              >
                <span className="font-display text-3xl">{t("free")}</span>
                <span className="text-lg leading-relaxed text-muted">{t("freeText")}</span>
              </Link>
            </li>
          </ul>
          <p className="mt-6 text-base text-muted">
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
        </section>
      </div>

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
  );
}

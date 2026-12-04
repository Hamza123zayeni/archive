import { getExhibitions, isMuseum3DReady } from "@/src/data";
import SiteHeader from "@/src/layout/SiteHeader";
import ArrivalGate from "@/src/home/ArrivalGate";
import Journey from "@/src/journey/Journey";
import "@/src/home/home.css";

/**
 * Accueil : l'arrivée en 2046 (l'IA obscure et le saut dans le temps), puis
 * un voyage guidé en sept étapes dans l'archive en 3D, raconté par Écho.
 * Tout le contenu est en texte ; la 3D n'est qu'un décor, et
 * « Quitter le voyage » mène au musée sans 3D.
 */
export default function Home() {
  const exhibits = getExhibitions().map(({ id, title, year }) => ({ id, title, year }));

  return (
    <ArrivalGate>
      <Journey header={<SiteHeader />} exhibits={exhibits} museum3DReady={isMuseum3DReady()} />
    </ArrivalGate>
  );
}

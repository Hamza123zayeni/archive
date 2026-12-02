import "./effects.css";

/**
 * Fond vivant et discret : étoiles qui dérivent lentement et lueur qui
 * respire. CSS seulement, fixé derrière le contenu, immobile si
 * l'utilisateur préfère réduire les animations.
 */
export default function Starfield() {
  return (
    <div aria-hidden="true" className="fx-starfield">
      <div className="fx-nebula" />
      <div className="fx-starsFar" />
      <div className="fx-stars" />
    </div>
  );
}

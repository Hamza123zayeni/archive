/**
 * Annonce un message aux lecteurs d'écran, dans la zone #annonces du layout.
 * À utiliser seulement pour les actions du visiteur lui-même (« Souvenir
 * restauré, +6 % »), jamais pour l'activité des autres visiteurs.
 */
export function announce(message: string) {
  const region = document.getElementById("annonces");
  if (!region) return;
  // Vider puis remplir : le même message répété est annoncé de nouveau.
  region.textContent = "";
  window.setTimeout(() => {
    region.textContent = message;
  }, 50);
}

/*! (c) 2026 Tessera. All rights reserved. Preview build: no copying, modification or reverse engineering. See NOTICE.txt. */
// French for French-speaking browsers, English for the others. `?lang=fr|en` forces one.
// The page is written in French: this translates its texts, attributes included.
const asked = new URLSearchParams(location.search).get('lang') ?? navigator.languages?.[0] ?? navigator.language ?? 'en';
export const lang = asked.toLowerCase().startsWith('fr') ? 'fr' : 'en';

const EN = {
  'Tessera · bientôt disponible': 'Tessera · coming soon',
  'Tessera · Crédits': 'Tessera · Credits',
  'Bientôt disponible': 'Coming soon',
  'Briques · format LDraw · bureau et web': 'Bricks · LDraw format · desktop and web',
  'Vos modèles,': 'Your models,',
  'mis en scène.': 'on stage.',
  'Tessera Studio ouvre vos fichiers LDraw, les édite, les anime dans des décors, et en tire la notice de montage.': 'Tessera Studio opens your LDraw files, edits them, animates them in settings, and makes their building instructions.',
  'Land Rover Defender en briques dans un décor désertique': 'A Land Rover Defender made of bricks in a desert setting',
  'Crédits et marques': 'Credits and trademarks',
  'Explorer': 'Explore',
  'Préparation de la scène…': 'Preparing the scene…',
  'Préparation de la scène… {0} pièces de bibliothèque': 'Preparing the scene… {0} library parts',
  'Le modèle est prêt, en 3D temps réel': 'The model is ready, in real-time 3D',
  'Un instant, on entre dès que c’est prêt…': 'One moment, we go in as soon as it is ready…',
  'Explorer sans le son': 'Explore without sound',
  'Sans le son': 'No sound',
  'Glisser : tourner · Maj + glisser : déplacer · Molette : zoom · Échap : sortir': 'Drag: turn · Shift + drag: move · Wheel: zoom · Esc: leave',
  'Décor': 'Setting', 'Moment': 'Time', 'Météo': 'Weather',
  'Journée': 'Daytime', 'Coucher de soleil': 'Sunset', 'Clair': 'Clear', 'Voilé': 'Hazy', 'Couvert': 'Overcast', 'Orage': 'Storm',
  'Réglages du décor': 'Setting controls', 'Réglages': 'Controls', 'Réinitialiser': 'Reset',
  'Écarteler': 'Explode', 'Rassembler': 'Assemble', 'Rotation': 'Rotate', 'Recentrer': 'Recentre', 'Son': 'Sound',
  'Plein écran': 'Full screen', 'Quitter le plein écran': 'Leave full screen', 'Sortir': 'Leave',
  'Désert': 'Desert', 'Vallée': 'Valley', 'Jungle': 'Jungle', 'Marécage': 'Swamp', 'Toundra': 'Tundra',
  'Désert arctique': 'Arctic desert', 'Océan tropical': 'Tropical ocean', 'Océan arctique': 'Arctic ocean',
  'Studio photo': 'Photo studio', 'Salle sombre': 'Dark room', 'Plateau': 'Turntable',
  'Ciel': 'Sky', 'Sol': 'Ground', 'Structure': 'Structure', 'Rendu': 'Render', 'Général': 'General',
  'Ouvrez, éditez et animez vos fichiers LDraw, et tirez-en la notice de montage.': 'Open, edit and animate your LDraw files, and make their building instructions.',
  'Ambiance': 'Mood', 'Tous les réglages': 'All controls', 'Fermer': 'Close',
  '1 doigt : tourner · 2 doigts : zoom': 'One finger: turn · two fingers: zoom',
  'Soleil': 'Sun', 'Hauteur du soleil': 'Sun height', 'Montagnes': 'Mountains', 'Relief': 'Relief',
  'Avancé ({0})': 'Advanced ({0})', 'Ce décor n’a pas de réglage propre.': 'This setting has no control of its own.',
  // credits page
  'Retour': 'Back', 'Crédits': 'Credits',
  'Ce que vous voyez a été construit par la communauté LDraw. Merci.': 'What you see was built by the LDraw community. Thank you.',
  'Le modèle': 'The model', 'Les pièces': 'The parts', 'Licences': 'Licences',
  'Modélisé par': 'Modelled by', '{0} fichiers de la bibliothèque': '{0} library files', '{0} auteurs': '{0} authors',
  'Les fichiers LDraw restent sous leurs propres licences :': 'The LDraw files stay under their own licences:',
  'Lire les conditions complètes': 'Read the full terms',
  'Conditions d’utilisation': 'Terms of use',
  'Composants libres': 'Open-source components',
  '© 2026 Tessera. Tous droits réservés. La rétro-ingénierie de cet aperçu n’est pas autorisée.': '© 2026 Tessera. All rights reserved. Reverse engineering this preview is not permitted.',
  'LEGO® est une marque du groupe LEGO, qui ne parraine, n’autorise ni n’approuve ce projet. LDraw™ est une marque détenue et concédée par la succession Jessiman. Land Rover et Defender sont des marques de leurs propriétaires.': 'LEGO® is a trademark of the LEGO Group, which does not sponsor, authorise or endorse this project. LDraw™ is a trademark owned and licensed by the Jessiman Estate. Land Rover and Defender are trademarks of their owners.',
};

/** The text in the page's language; `{0}` is replaced by `value`. */
export const t = (text, value) => (lang === 'fr' ? text : EN[text] ?? text).replace('{0}', value);

export function translatePage(root = document.body) {
  document.documentElement.lang = lang;
  if (lang === 'fr') return;
  document.title = t(document.title);
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const text = node.textContent.trim();
    if (EN[text]) node.textContent = node.textContent.replace(text, EN[text]);
  }
  for (const attribute of ['aria-label', 'title', 'alt']) {
    for (const e of root.querySelectorAll(`[${attribute}]`)) {
      if (EN[e.getAttribute(attribute)]) e.setAttribute(attribute, EN[e.getAttribute(attribute)]);
    }
  }
}

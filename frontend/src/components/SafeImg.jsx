import { useState } from 'react';

/**
 * Image avec repli : si le src est absent ou casse (404, coupe reseau...),
 * une silhouette de remplacement est affichee a la place d'une image vide.
 * Les classes/styles d'origine sont conserves sur l'element <img>.
 */

const personSvg = (bg, fg) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
      `<rect width="64" height="64" fill="${bg}"/>` +
      `<circle cx="32" cy="25" r="11" fill="${fg}"/>` +
      `<path d="M9 57c0-12 10-20 23-20s23 8 23 20" fill="${fg}"/></svg>`
  );

const transparentSvg =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"/>');

/** Repli « silhouette » (avatares, photos de profil). */
export const IMG_FALLBACK = personSvg('#94a3b8', '#64748b');
/** Repli transparent (tuiles de carte : mieux vaut un trou qu'une icône). */
export const IMG_EMPTY = transparentSvg;

export default function SafeImg({ src, fallback = IMG_FALLBACK, alt = '', ...rest }) {
  // Reset du repli si le src change (nouvelle photo, nouvelle tuile...)
  const [state, setState] = useState({ src, failed: false });
  if (state.src !== src) setState({ src, failed: false });

  const url = !src || state.failed ? fallback : src;
  return (
    <img
      src={url}
      alt={alt}
      onError={() => setState((s) => (s.failed ? s : { ...s, failed: true }))}
      {...rest}
    />
  );
}

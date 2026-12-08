/** Carte verre — panneau rgba blanc sur le dégradé (voir user.css).
 *  `as` permet de changer l'élément rendu (ex. as="form"). */
export default function GlassCard({ variant = '', className = '', as: Tag = 'section', children, ...rest }) {
  const cls = ['u-card', variant, className].filter(Boolean).join(' ');
  return (
    <Tag className={cls} {...rest}>
      {children}
    </Tag>
  );
}

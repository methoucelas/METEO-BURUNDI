/** Champ de formulaire : label + input/select (styles dans user.css). */
export default function FormField({ label, children, className = '' }) {
  return (
    <div className={`u-field ${className}`.trim()}>
      <label>{label}</label>
      {children}
    </div>
  );
}

export default function BrandMark({ className = 'brand-icon' }) {
  return (
    <span className={className} aria-hidden="true">
      <img className="brand-mark-image brand-mark-light" src="/parcelsetus-logo.svg" alt="" draggable="false" />
      <img className="brand-mark-image brand-mark-dark" src="/parcelsetus-logo-dark.svg" alt="" draggable="false" />
    </span>
  );
}

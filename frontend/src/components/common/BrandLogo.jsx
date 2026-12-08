export function BrandLogo({
  size = 38,
  subtitle = 'Delivery Manager',
  theme = 'dark',
  compact = false,
}) {
  const isDark = theme === 'dark';

  return (
    <div className={`brand-lockup ${isDark ? 'brand-lockup-dark' : 'brand-lockup-light'}`}>
      <div
        className="brand-mark brand-mark-clean"
        style={{ width: size, height: size }}
        aria-label="AguaVita"
      >
        <img
          src="/assets/images/logo.png"
          alt="AguaVita"
          width={size}
          height={size}
        />
      </div>

      {!compact && (
        <div className="brand-copy">
          <div className="brand-title-row">
            <strong className="brand-name">AguaVita</strong>
          </div>
          {subtitle && <small className="brand-sub">{subtitle}</small>}
        </div>
      )}
    </div>
  );
}

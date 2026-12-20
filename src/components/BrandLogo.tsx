export function BrandLogo({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="9" fill="#125C63" />
      <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="8.25" stroke="#5EE0BF" strokeOpacity="0.35" strokeWidth="1.5" />
      {/* İki atölye hattının ortak köprüyle birleşimini simgeleyen geometrik marka */}
      <rect x="8" y="10" width="6" height="16" rx="2" fill="#FFFFFF" />
      <rect x="22" y="10" width="6" height="16" rx="2" fill="#79E7CB" />
      <rect x="13" y="15.5" width="10" height="5" rx="1.5" fill="#FFFFFF" />
      <circle cx="18" cy="18" r="1.6" fill="#125C63" />
    </svg>
  );
}

/* Hand-rolled inline SVGs, no icon dependency.
 * One contract for all of them: 16 viewBox, outline only, 1.5 stroke, round
 * caps and joins, currentColor, aria-hidden. Icons never carry meaning alone;
 * every one sits beside a text label. */

interface IconProps {
  size?: number | string;
  className?: string;
}

function Icon({
  size = 'var(--icon-md)',
  className,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="var(--icon-stroke)"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M5.4 8.2l1.9 1.9 3.3-3.9" />
    </Icon>
  );
}

export function IconWarning(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8 2.2L14.4 13H1.6L8 2.2z" />
      <path d="M8 6.4v3" />
      <path d="M8 11.2h.01" />
    </Icon>
  );
}

export function IconDanger(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.6 1.9h4.8l3.7 3.7v4.8l-3.7 3.7H5.6L1.9 10.4V5.6z" />
      <path d="M8 5.2v3.4" />
      <path d="M8 11.1h.01" />
    </Icon>
  );
}

export function IconNetwork(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M1.75 8h12.5" />
      <path d="M8 1.75c1.7 1.9 2.6 4 2.6 6.25S9.7 12.35 8 14.25C6.3 12.35 5.4 10.25 5.4 8S6.3 3.65 8 1.75z" />
    </Icon>
  );
}

export function IconFile(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9.2 1.8H4.6a1.2 1.2 0 00-1.2 1.2v10a1.2 1.2 0 001.2 1.2h6.8a1.2 1.2 0 001.2-1.2V5.1z" />
      <path d="M9.2 1.8v3.3h3.4" />
    </Icon>
  );
}

export function IconKey(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="5" cy="11" r="2.9" />
      <path d="M7.1 8.9l6-6" />
      <path d="M11 5l1.6 1.6" />
    </Icon>
  );
}

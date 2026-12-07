import type { SVGProps } from 'react';

export type IconName =
  | 'play'
  | 'pause'
  | 'reset'
  | 'skip'
  | 'settings'
  | 'expand'
  | 'collapse'
  | 'pip'
  | 'minus'
  | 'plus'
  | 'trash'
  | 'bell'
  | 'x'
  | 'clock'
  | 'pomodoro'
  | 'timer'
  | 'stopwatch'
  | 'image'
  | 'check';

interface Props extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 18, ...rest }: Props) {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  };

  switch (name) {
    case 'play':
      return (
        <svg {...base} {...rest} fill="currentColor" stroke="none">
          <path d="M8 5.2v13.6L19.4 12z" />
        </svg>
      );
    case 'pause':
      return (
        <svg {...base} {...rest} fill="currentColor" stroke="none">
          <rect x="6.2" y="5" width="4.2" height="14" rx="1.4" />
          <rect x="13.6" y="5" width="4.2" height="14" rx="1.4" />
        </svg>
      );
    case 'reset':
      return (
        <svg {...base} {...rest}>
          <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
          <path d="M3.4 4.2v4.6h4.6" />
        </svg>
      );
    case 'skip':
      return (
        <svg {...base} {...rest} fill="currentColor" stroke="none">
          <path d="M4.5 5.4v13.2L15 12z" />
          <rect x="17" y="5.2" width="2.6" height="13.6" rx="1.1" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...base} {...rest}>
          <path d="M4 7h6.5M15.5 7H20M4 12h3.5M12.5 12H20M4 17h9M17.5 17H20" />
          <circle cx="13" cy="7" r="2.1" />
          <circle cx="10" cy="12" r="2.1" />
          <circle cx="15" cy="17" r="2.1" />
        </svg>
      );
    case 'expand':
      return (
        <svg {...base} {...rest}>
          <path d="M4 14v6h6M20 10V4h-6M20 4l-7.5 7.5M4 20l7.5-7.5" />
        </svg>
      );
    case 'collapse':
      return (
        <svg {...base} {...rest}>
          <path d="M10 20H4v-6M14 4h6v6M20 4l-7.5 7.5M4 20l7.5-7.5" />
        </svg>
      );
    case 'pip':
      return (
        <svg {...base} {...rest}>
          <rect x="3" y="4.5" width="18" height="15" rx="2.6" />
          <rect x="12" y="11.5" width="7.2" height="6.4" rx="1.6" />
        </svg>
      );
    case 'minus':
      return (
        <svg {...base} {...rest}>
          <path d="M5 12h14" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...base} {...rest}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...base} {...rest}>
          <path d="M4 7h16M9.5 7V4.5h5V7M6.4 7l.9 12.5h9.4L17.6 7M10 11v5M14 11v5" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...base} {...rest}>
          <path d="M12 3.2a6 6 0 0 0-6 6v3.7l-1.7 3.1h15.4L18 12.9V9.2a6 6 0 0 0-6-6z" />
          <path d="M9.8 19.2a2.4 2.4 0 0 0 4.4 0" />
        </svg>
      );
    case 'x':
      return (
        <svg {...base} {...rest}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...base} {...rest}>
          <circle cx="12" cy="12" r="8.6" />
          <path d="M12 7.4V12l3.1 2" />
        </svg>
      );
    case 'pomodoro':
      return (
        <svg {...base} {...rest}>
          <circle cx="12" cy="13.4" r="7.4" />
          <path d="M12 6c-.2-1.6.7-2.8 2.6-3.2" />
          <path d="M8.4 7.2 6.6 5.4M15.6 7.2l1.8-1.8" />
        </svg>
      );
    case 'timer':
      return (
        <svg {...base} {...rest}>
          <path d="M9.4 2.8h5.2M12 2.8v2.4" />
          <circle cx="12" cy="14" r="7.3" />
          <path d="M12 14V10" />
        </svg>
      );
    case 'stopwatch':
      return (
        <svg {...base} {...rest}>
          <circle cx="12" cy="13.6" r="7.4" />
          <path d="M12 13.6V9.2M9.2 2.6h5.6M18.6 6.4l1.4-1.4" />
        </svg>
      );
    case 'image':
      return (
        <svg {...base} {...rest}>
          <rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2.4" />
          <circle cx="9" cy="9.4" r="1.6" />
          <path d="M4.2 17.6l4.9-5 4.3 4.2 3-2.8 3.4 3.4" />
        </svg>
      );
    case 'check':
      return (
        <svg {...base} {...rest}>
          <path d="M4.8 12.6l4.6 4.6 9.8-10.4" />
        </svg>
      );
    default:
      return null;
  }
}

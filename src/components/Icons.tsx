import type { CSSProperties, ReactNode } from 'react';

export type IconName =
  | 'play'
  | 'pause'
  | 'skipBack'
  | 'skipForward'
  | 'search'
  | 'heart'
  | 'eye'
  | 'comment'
  | 'user'
  | 'users'
  | 'music'
  | 'video'
  | 'image'
  | 'upload'
  | 'message'
  | 'bell'
  | 'moon'
  | 'sun'
  | 'menu'
  | 'close'
  | 'plus'
  | 'chevronLeft'
  | 'chevronRight'
  | 'chevronDown'
  | 'trash'
  | 'minimize'
  | 'maximize'
  | 'logout'
  | 'list'
  | 'share'
  | 'lock'
  | 'mail'
  | 'globe'
  | 'check'
  | 'clock'
  | 'arrowRight'
  | 'arrowLeft'
  | 'volume'
  | 'mute'
  | 'star'
  | 'camera'
  | 'film'
  | 'home'
  | 'info'
  | 'edit';

const icons: Record<IconName, ReactNode> = {
  play: <path d="M7 4.5v15l13-7.5-13-7.5z" fill="currentColor" />,
  pause: (
    <>
      <rect x="6" y="4.5" width="4" height="15" rx="0.6" fill="currentColor" />
      <rect x="14" y="4.5" width="4" height="15" rx="0.6" fill="currentColor" />
    </>
  ),
  skipBack: (
    <>
      <path d="M6 5v14" />
      <path d="M19 5.5 9.5 12 19 18.5v-13z" fill="currentColor" />
    </>
  ),
  skipForward: (
    <>
      <path d="M18 5v14" />
      <path d="M5 5.5 14.5 12 5 18.5v-13z" fill="currentColor" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.2" />
      <path d="m15.2 15.2 4.6 4.6" />
    </>
  ),
  heart: <path d="M20.3 5.6a5 5 0 0 0-7.1 0L12 6.8l-1.2-1.2a5 5 0 1 0-7.1 7.1L12 21l8.3-8.3a5 5 0 0 0 0-7.1z" />,
  eye: (
    <>
      <path d="M2.2 12S5.7 5.5 12 5.5 21.8 12 21.8 12 18.3 18.5 12 18.5 2.2 12 2.2 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  comment: <path d="M20.5 11.2c0 4.1-3.8 7.4-8.5 7.4-1 0-2-.2-2.9-.4L4 20l1.4-3.7C3.9 15 3 13.2 3 11.2 3 7.1 6.8 3.8 11.5 3.8s9 3.3 9 7.4z" />,
  user: (
    <>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M2.8 19.8c.7-3.3 3.1-5 6.2-5s5.5 1.7 6.2 5" />
      <path d="M15.5 5.8a3.1 3.1 0 0 1 0 5.9M17 14.8c2.3.4 3.8 1.9 4.3 4.3" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V5.5l10-2V16" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </>
  ),
  video: (
    <>
      <rect x="2.8" y="5.8" width="13" height="12.4" rx="2" />
      <path d="m15.8 10.2 5.4-3.1v9.8l-5.4-3.1" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="1.6" />
      <circle cx="8.2" cy="9" r="1.6" />
      <path d="m4 17.5 5.1-5 3.4 3.2 2.6-2.4 5 4.7" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4.5" />
      <path d="m7.2 9 4.8-4.8L16.8 9" />
      <path d="M4.5 16.5v3.2h15v-3.2" />
    </>
  ),
  message: <path d="M4 4.8h16v12H8.3L4 20V4.8z" />,
  bell: (
    <>
      <path d="M18.2 16.3H5.8c1.2-1.4 1.8-3.4 1.8-5.9 0-3.1 1.6-5.4 4.4-5.4s4.4 2.3 4.4 5.4c0 2.5.6 4.5 1.8 5.9z" />
      <path d="M9.8 19a2.3 2.3 0 0 0 4.4 0" />
    </>
  ),
  moon: <path d="M20.2 14.3A8.3 8.3 0 0 1 9.7 3.8 8.5 8.5 0 1 0 20.2 14.3z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
    </>
  ),
  menu: <path d="M4 6.5h16M4 12h16M4 17.5h16" />,
  close: <path d="m5.5 5.5 13 13M18.5 5.5l-13 13" />,
  plus: <path d="M12 4.5v15M4.5 12h15" />,
  chevronLeft: <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />,
  chevronRight: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  chevronDown: <path d="m5.5 9 6.5 6.5L18.5 9" />,
  trash: (
    <>
      <path d="M4.5 6.5h15M9 6.5V4h6v2.5M6.3 6.5l1 13.2h9.4l1-13.2M10 10.2v6M14 10.2v6" />
    </>
  ),
  minimize: <path d="M5 12.5h14" />,
  maximize: <path d="M5 9.5h14M5 14.5h14" />,
  logout: (
    <>
      <path d="M9.5 4H4.5v16h5" />
      <path d="M10 12h10M16 8l4 4-4 4" />
    </>
  ),
  list: (
    <>
      <path d="M4 6.5h2M9 6.5h11M4 12h2M9 12h11M4 17.5h2M9 17.5h11" />
    </>
  ),
  share: (
    <>
      <circle cx="6" cy="12" r="2.3" />
      <circle cx="17.5" cy="5.8" r="2.3" />
      <circle cx="17.5" cy="18.2" r="2.3" />
      <path d="m8 10.8 7.3-3.9M8 13.2l7.3 3.9" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="1.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.2" width="18" height="13.6" rx="1.5" />
      <path d="m3.8 6.4 8.2 6.4 8.2-6.4" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M3.5 12h17M12 3.2c2.8 2.6 4 5.8 4 8.8s-1.2 6.2-4 8.8c-2.8-2.6-4-5.8-4-8.8s1.2-6.2 4-8.8z" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5 10-11" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 6.8V12l3.5 2" />
    </>
  ),
  arrowRight: <path d="M4.5 12h15M14 6.5l5.5 5.5L14 17.5" />,
  arrowLeft: <path d="M19.5 12h-15M10 6.5 4.5 12 10 17.5" />,
  volume: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5z" />
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.3a8 8 0 0 1 0 11.4" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5z" />
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    </>
  ),
  star: <path d="m12 3 2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.5 3 1.2-6.2L3.1 9.5l6.2-.8L12 3z" />,
  camera: (
    <>
      <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8z" />
      <circle cx="12" cy="13.2" r="3.3" />
    </>
  ),
  film: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="1.4" />
      <path d="M7 4.5v15M17 4.5v15M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4" />
    </>
  ),
  home: (
    <>
      <path d="m3.5 11 8.5-7 8.5 7" />
      <path d="M5.5 9.5v10h13v-10M10 19.5v-5h4v5" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 10.5v6M12 7.3v.2" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4.2l10.6-10.6a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8V20z" />
      <path d="m13.2 6.6 4.2 4.2" />
    </>
  ),
};

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  filled?: boolean;
  style?: CSSProperties;
}

export function Icon({ name, size = 14, className, filled = false, style }: IconProps) {
  const isHeart = name === 'heart' || name === 'star';
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled && isHeart ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {icons[name]}
    </svg>
  );
}

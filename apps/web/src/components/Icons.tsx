import type { ReactNode } from "react";

type IconProps = {
  size?: number;
  className?: string;
};

function base(size: number, className: string | undefined, children: ReactNode) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export const IconPlus = ({ size = 18, className }: IconProps) =>
  base(size, className, <><path d="M12 5v14" /><path d="M5 12h14" /></>);

export const IconBell = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </>,
  );

export const IconLogout = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </>,
  );

export const IconArrowLeft = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </>,
  );

export const IconSearch = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>,
  );

export const IconTrash = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </>,
  );

export const IconEdit = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </>,
  );

export const IconCheck = ({ size = 18, className }: IconProps) =>
  base(size, className, <path d="m20 6-11 11-5-5" />);

export const IconBoard = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d="M15 3v18" />
    </>,
  );

export const IconFolder = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />,
  );

export const IconChart = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <path d="M3 3v18h18" />
      <path d="M7 15l3-4 3 2 4-6" />
    </>,
  );

export const IconComment = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />,
  );

export const IconChecklist = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <path d="m3 7 2 2 4-4" />
      <path d="m3 17 2 2 4-4" />
      <path d="M13 6h8" />
      <path d="M13 18h8" />
    </>,
  );

export const IconCalendar = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4" />
      <path d="M8 3v4" />
      <path d="M3 11h18" />
    </>,
  );

export const IconFlag = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <path d="M5 21V4" />
      <path d="M5 4h12l-2 4 2 4H5" />
    </>,
  );

export const IconChevronRight = ({ size = 18, className }: IconProps) =>
  base(size, className, <path d="m9 18 6-6-6-6" />);

export const IconActivity = ({ size = 18, className }: IconProps) =>
  base(
    size,
    className,
    <>
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    </>,
  );

export const IconClose = ({ size = 18, className }: IconProps) =>
  base(size, className, <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>);

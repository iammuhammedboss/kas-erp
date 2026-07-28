/* Compact inline SVG icons — no external icon dep, mobile-friendly. */

type P = React.SVGProps<SVGSVGElement>;
const I = (p: P, d: React.ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    width={22}
    height={22}
    {...p}
  >
    {d}
  </svg>
);

export const IconHome = (p: P) => I(p, <><path d="M3 11.5 12 4l9 7.5" /><path d="M5 10v10h14V10" /></>);
export const IconUsers = (p: P) => I(p, <><circle cx="9" cy="8" r="3.2" /><path d="M2.5 20c.6-3.3 3.4-5.2 6.5-5.2s5.9 1.9 6.5 5.2" /><circle cx="17" cy="9.5" r="2.5" /><path d="M16 14.5c2.6 0 4.7 1.5 5.5 4" /></>);
export const IconCar = (p: P) => I(p, <><path d="M5 16h14M4 13l1.5-4.5A2 2 0 0 1 7.4 7h9.2a2 2 0 0 1 1.9 1.5L20 13M4 13v4h2v-2M20 13v4h-2v-2M4 13h16" /><circle cx="7.5" cy="16" r="1.3" /><circle cx="16.5" cy="16" r="1.3" /></>);
export const IconQuote = (p: P) => I(p, <><path d="M6 4h9l4 4v12H6z" /><path d="M14 4v5h5M9 12h7M9 16h7" /></>);
export const IconWrench = (p: P) => I(p, <><path d="M14.7 6.3a4 4 0 0 1 4 4l-9 9a2 2 0 1 1-2.8-2.8l9-9-1.2-1.2a4 4 0 0 1 0 0z" /><path d="M14.7 6.3 17 4l3 3-2.3 2.3" /></>);
export const IconReceipt = (p: P) => I(p, <><path d="M6 3v18l2-1.5L10 21l2-1.5L14 21l2-1.5L18 21V3z" /><path d="M9 8h6M9 12h6M9 16h4" /></>);
export const IconBox = (p: P) => I(p, <><path d="M3 7.5 12 3l9 4.5v9L12 21 3 16.5z" /><path d="M3 7.5 12 12l9-4.5M12 12v9" /></>);
export const IconCart = (p: P) => I(p, <><path d="M3 4h2l2.4 11.5a2 2 0 0 0 2 1.5H18a2 2 0 0 0 2-1.5L21.5 8H6" /><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /></>);
export const IconBank = (p: P) => I(p, <><path d="M3 9 12 4l9 5M5 9v9M19 9v9M9 11v6M15 11v6M3 20h18" /></>);
export const IconChart = (p: P) => I(p, <><path d="M4 20V8M10 20v-7M16 20v-4M22 20H2" /></>);
export const IconCog = (p: P) => I(p, <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.8 1.8 0 0 0 .4 2l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.8 1.8 0 0 0-2-.4 1.8 1.8 0 0 0-1.1 1.7V21a2 2 0 1 1-4 0v-.1a1.8 1.8 0 0 0-1.2-1.7 1.8 1.8 0 0 0-2 .4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.8 1.8 0 0 0 .4-2 1.8 1.8 0 0 0-1.7-1.1H3a2 2 0 1 1 0-4h.1a1.8 1.8 0 0 0 1.7-1.2 1.8 1.8 0 0 0-.4-2l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.8 1.8 0 0 0 2 .4h0a1.8 1.8 0 0 0 1.1-1.7V3a2 2 0 1 1 4 0v.1a1.8 1.8 0 0 0 1.1 1.7h0a1.8 1.8 0 0 0 2-.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.8 1.8 0 0 0-.4 2v0a1.8 1.8 0 0 0 1.7 1.1H21a2 2 0 1 1 0 4h-.1a1.8 1.8 0 0 0-1.7 1.1z" /></>);
export const IconShield = (p: P) => I(p, <><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /></>);
export const IconScan = (p: P) => I(p, <><path d="M4 7V5a1 1 0 0 1 1-1h2M20 7V5a1 1 0 0 0-1-1h-2M4 17v2a1 1 0 0 0 1 1h2M20 17v2a1 1 0 0 1-1 1h-2" /><path d="M4 12h16" /></>);
export const IconSearch = (p: P) => I(p, <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const IconDownload = (p: P) => I(p, <><path d="M12 3v12M7 11l5 5 5-5" /><path d="M4 20h16" /></>);
export const IconBack = (p: P) => I(p, <path d="M15 19 8 12l7-7" />);
export const IconForward = (p: P) => I(p, <path d="M9 5 16 12 9 19" />);
export const IconMenu = (p: P) => I(p, <><path d="M4 7h16M4 12h16M4 17h16" /></>);
export const IconClose = (p: P) => I(p, <><path d="M6 6l12 12M18 6 6 18" /></>);
export const IconLogout = (p: P) => I(p, <><path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5" /><path d="M10 17l-5-5 5-5M5 12h12" /></>);
export const IconCamera = (p: P) => I(p, <><path d="M4 8h3l1.5-2h7L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>);
export const IconPlus = (p: P) => I(p, <><path d="M12 5v14M5 12h14" /></>);
export const IconCheck = (p: P) => I(p, <path d="m5 12 5 5L20 7" />);
export const IconWarn = (p: P) => I(p, <><path d="M12 4 2 20h20z" /><path d="M12 10v5M12 18v.01" /></>);
export const IconBell = (p: P) => I(p, <><path d="M6 18a3 3 0 0 0 12 0" /><path d="M18 14V11a6 6 0 1 0-12 0v3l-2 4h16z" /></>);
export const IconEye = (p: P) => I(p, <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>);
export const IconEyeOff = (p: P) => I(p, <><path d="M3 3l18 18" /><path d="M10.6 6.2A10 10 0 0 1 12 6c6.5 0 10 6 10 6a16 16 0 0 1-3 3.5M6.4 6.4C3.6 8 2 12 2 12s3.5 7 10 7c1.5 0 2.9-.3 4.1-.8" /><path d="M9.5 9.5a3 3 0 0 0 4 4" /></>);
export const IconUser = (p: P) => I(p, <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>);
export const IconClipboard = (p: P) => I(p, <><path d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1z" /><path d="M6 6h12v15H6z" /><path d="M9 11h6M9 15h6" /></>);
export const IconEdit = (p: P) => I(p, <><path d="M4 20h4l11-11-4-4L4 16z" /><path d="m13 6 4 4" /></>);
export const IconTrash = (p: P) => I(p, <><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7v13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7" /><path d="M10 11v6M14 11v6" /></>);
export const IconCopy = (p: P) => I(p, <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M6 16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>);
export const IconMore = (p: P) => I(p, <><circle cx="12" cy="5" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="12" cy="19" r="1.4" /></>);

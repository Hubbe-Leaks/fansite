const PATHS = {
    heart: "M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z",
    comment: "M4 5h16v11H8l-4 4z",
    flag: "M5 21V4m0 0h11l-2 4 2 4H5",
    search: "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm5-2 4 4",
    image: "M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9.5a1.5 1.5 0 1 1 0-.01",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0",
    mask: "M3 9c3-2 6-2 9 0 3-2 6-2 9 0v2c0 4-3 6-6 6-2 0-3-2-3-2s-1 2-3 2c-3 0-6-2-6-6zM7 11h2m6 0h2",
    gem: "M6 4h12l3 5-9 11L3 9zM3 9h18M9 4l3 16 3-16",
    rocket: "M12 3c4 2 6 6 5 11l-5 3-5-3C6 9 8 5 12 3zm0 6v.01M8 16l-3 5 4-2m6-3 3 5-4-2",
    share: "M12 15V3m-4 4 4-4 4 4M5 13v7h14v-7",
    link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
    bell: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
    sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 3v4m-2-2h4M5 17v4m-2-2h4",
    star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
    people: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-6 9a6 6 0 0 1 12 0M16 11a3 3 0 1 0-1-5.8M17 14a6 6 0 0 1 4 6",
    calendar: "M4 6h16v14H4zM4 10h16M8 3v4m8-4v4",
    reply: "M9 7 4 12l5 5M4 12h11a5 5 0 0 1 5 5v1",
    "thumb-up": "M7 10v10H4V10zm0 0 4-7a2 2 0 0 1 3 2l-1 4h5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 16.8 20H7",
    "thumb-down": "M7 14V4H4v10zm0 0 4 7a2 2 0 0 0 3-2l-1-4h5a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 16.8 4H7",
    at: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm0 0v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1",
    close: "M6 6l12 12M18 6 6 18",
    check: "M5 12l5 5 9-10",
    info: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zm0-5v-5m0-3v-.01",
    pin: "M9 4h6l-1 6 3 3H7l3-3zM12 13v8",
    chevron: "M9 6l6 6-6 6",
    "chevron-down": "M6 9l6 6 6-6",
    filter: "M4 5h16l-6 7.5V18l-4 2v-7.5z",
    grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8",
    bug: "M8 9a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0zM12 11v7M4 12h4M16 12h4M5 7l3 2M19 7l-3 2M5 18l3-2M19 18l-3-2",
    sofa: "M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4H3zM5 17v2M19 17v2",
    door: "M6 3h12v18H6zM14.5 12h.01M4 21h16",
    tag: "M3 12V4h8l10 10-8 8zM7.5 8.5h.01",
    flame: "M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 2 2.5 2 3.5C12 7 12 5 12 3z",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
    globe: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
    lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
    clock: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zm0-13v4l3 2",
    sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
    moon: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z",
    home: "M4 11 12 4l8 7v9h-5v-6H9v6H4z",
    edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    "eye-off": "M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6",
    more: "M5 12h.01M12 12h.01M19 12h.01",
    trash: "M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3",
    repost: "M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3",
    send: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
    poll: "M4 20h16M7 16V10m5 6V5m5 11v-4",
    plus: "M12 5v14M5 12h14",
    smile: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM8.5 14.5s1.3 1.5 3.5 1.5 3.5-1.5 3.5-1.5M9 9.5h.01M15 9.5h.01",
    menu: "M4 7h16M4 12h16M4 17h16",
    accessibility: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 7.5v.01M7.5 10l4.5 1 4.5-1M12 11v3l-2.5 3.5M12 14l2.5 3.5",
    hand: "M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7 6 6 0 0 1-5-3l-2-3.5a1.5 1.5 0 0 1 2.6-1.5L8 13",
    "arrows-horizontal": "M8 7l-5 5 5 5M16 7l5 5-5 5M3 12h18",
    volume: "M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12",
    stop: "M7 7h10v10H7z",
    inbox: "M4 13h4l2 3h4l2-3h4M4 13l2.5-8h11l2.5 8v6H4z",
    play: "M8 5l11 7-11 7z",
    pause: "M8 5v14M16 5v14",
    instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm5.5-9.5v.01",
    tiktok: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.5 2.5 4.5 5 4.5",
    discord: "M8 7c2.6-.8 5.4-.8 8 0l2 2c1 2.5 1.5 5 1.3 7.5-1.6 1.2-3.3 2-5 2.5L13.5 17h-3L9.7 19c-1.7-.5-3.4-1.3-5-2.5C4.5 14 5 11.5 6 9zM9.5 13.5v.01M14.5 13.5v.01",
} as const;

export type IconName = keyof typeof PATHS;

interface IconProps {
    name: IconName;
    size?: number;
    className?: string;
    filled?: boolean;
}

export function Icon({ name, size = 20, className, filled = false }: IconProps) {
    return (
        <svg
            className={className}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill={filled ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            <path d={PATHS[name]} />
        </svg>
    );
}

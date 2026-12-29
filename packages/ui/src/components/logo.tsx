/** Two sheets, one behind the other: a profile and the resume made from it. `app/icon.svg` of `web` is the same sign. */
export function Logo() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <rect
        x="8"
        y="2"
        width="13"
        height="17"
        rx="2.5"
        className="fill-primary/25"
      />
      <rect
        x="3"
        y="5"
        width="13"
        height="17"
        rx="2.5"
        className="fill-primary"
      />
      <path
        d="M6.5 10h6M6.5 13.5h6M6.5 17h3.5"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

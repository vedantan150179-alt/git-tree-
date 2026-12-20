import type { BoxShapeId } from "@/lib/styles";

export function BoxShapeIcon({ shape }: { shape: BoxShapeId }) {
  switch (shape) {
    case "tall":
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M18 4L27 9V26.5L18 32L9 26.5V9L18 4Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M9 9L18 14L27 9M18 14V32"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "flat":
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M18 11L31.5 17V24L18 30L4.5 24V17L18 11Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M4.5 17L18 23L31.5 17M18 23V30"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "hatbox":
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <ellipse cx="18" cy="12" rx="11" ry="4.6" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M7 12V24.5C7 27.1 11.9 29.2 18 29.2C24.1 29.2 29 27.1 29 24.5V12"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
      );
    case "heart":
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M18 29C18 29 6.5 21.8 6.5 13.8C6.5 9.8 9.6 7 13.2 7C15.5 7 17.2 8.2 18 9.8C18.8 8.2 20.5 7 22.8 7C26.4 7 29.5 9.8 29.5 13.8C29.5 21.8 18 29 18 29Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "pillow":
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M6.5 11C12 9 24 9 29.5 11C28 16 28 20 29.5 25C24 27 12 27 6.5 25C8 20 8 16 6.5 11Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M18 9.5V26.5" stroke="currentColor" strokeWidth="1.4" opacity="0.7" />
        </svg>
      );
    case "hex":
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <polygon
            points="18,6 28.5,12 28.5,24 18,30 7.5,24 7.5,12"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M7.5 12L18 18L28.5 12M18 18V30" stroke="currentColor" strokeWidth="1.4" opacity="0.7" />
        </svg>
      );
    case "cube":
    default:
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M18 5.5L29 11.5V24.5L18 30.5L7 24.5V11.5L18 5.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M7 11.5L18 17.5L29 11.5M18 17.5V30.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

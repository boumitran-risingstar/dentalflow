import type { SVGProps } from 'react';

export function ToothIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M9.5 10c.83-1.4 2.4-2.2 4.1-2 1.3.1 2.6.9 3.2 2.1.4.8.4 1.7 0 2.5-.8 1.5-2.2 2.7-3.6 3.5-1.5.8-3.2 1.1-4.8.5-1.6-.6-2.9-2.1-3.3-3.8-.3-1 .1-2.1.8-3Z" />
      <path d="M12 12.5a4.5 4.5 0 0 0 4.5-4.5" />
      <path d="M12 12.5a4.5 4.5 0 0 1-4.5-4.5" />
      <path d="M12 12.5V18" />
      <path d="M12 18h.01" />
      <path d="M10 21h4" />
      <path d="M12 3a1 1 0 0 1 1-1h0a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h0a1 1 0 0 1-1-1Z" />
    </svg>
  );
}

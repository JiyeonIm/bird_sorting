const PATHS = {
  undo: 'M9 7H4v5M4 12a8 8 0 1 1 3 6.2',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  restart: 'M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5',
  shuffle: 'M3 7h4l9 10h5M3 17h4l2.5-2.8M13.5 9.8L16 7h5M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5',
  branch: 'M3 16h18M8 16c0-4-2-6-5-6M17 5v6M14 8h6',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  book: 'M12 6c-2-2-5-2-8-1.5V18c3-.5 6-.5 8 1.5 2-2 5-2 8-1.5V4.5C17 4 14 4 12 6zM12 6v13.5',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  close: 'M6 6l12 12M18 6L6 18',
};

export function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

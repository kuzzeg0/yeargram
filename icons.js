const paths={
  upload:'<path d="M12 16V4m-5 5 5-5 5 5M5 16v4h14v-4"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 16 5-5 4 4 3-3 6 6"/>', 
  pause:'<path d="M9 5v14M15 5v14"/>',
  play:'<path d="m9 5 10 7-10 7Z"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  back:'<path d="m14 6-6 6 6 6"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .5-1.5 1-1.5 2M12 16h.01"/>'
};
export const icon=name=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||''}</svg>`;

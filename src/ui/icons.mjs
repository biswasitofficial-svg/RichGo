const outline = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    camera: '<path d="M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    play: '<path d="m8 5 11 7-11 7z"/>',
    video: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    logout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/>',
    house: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/>',
    "plus-circle": '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    "user-round": '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    medal: '<circle cx="12" cy="8" r="5"/><path d="m8.5 12-1 9 4.5-2.5 4.5 2.5-1-9"/>',
    wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18M16 14h2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    settings: '<path d="M10 2h4l.6 2.6 2 .9 2.3-1.4 2.8 2.8-1.4 2.3.9 2 2.6.6v4l-2.6.6-.9 2 1.4 2.3-2.8 2.8-2.3-1.4-2 .9-.6 2.6h-4l-.6-2.6-2-.9-2.3 1.4-2.8-2.8 1.4-2.3-.9-2-2.6-.6v-4l2.6-.6.9-2L2.3 6.9l2.8-2.8 2.3 1.4 2-.9z" transform="translate(12 12) scale(.78) translate(-12 -14)"/><circle cx="12" cy="12" r="3.2"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    "message-circle": '<path d="M21 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.7A8.5 8.5 0 1 1 21 11.5Z"/>',
    edit: '<path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    "shield-check": '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    edit: '<path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    "shield-check": '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>'
  };
  const filled = {
    grid: '<rect x="3" y="3" width="8" height="8" rx="1.6"/><rect x="13" y="3" width="8" height="8" rx="1.6"/><rect x="3" y="13" width="8" height="8" rx="1.6"/><rect x="13" y="13" width="8" height="8" rx="1.6"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    play: '<path d="M7 4.8a1 1 0 0 1 1.5-.86l12 7.2a1 1 0 0 1 0 1.72l-12 7.2A1 1 0 0 1 7 19.2z"/>',
    video: '<path d="M3 7a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m16 9 5-3v12l-5-3z"/>',
    users: '<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-7 10v-2a6 6 0 0 1 12 0v2zm15-10a3.5 3.5 0 1 0-1.4-6.7 5.8 5.8 0 0 1 0 7.4c.5-.4 1-.7 1.4-.7m-1 3a5.8 5.8 0 0 1 4 5.5V21h-5v-2a7.8 7.8 0 0 0-1.2-4.2z"/>',
    logout: '<path d="M10 17l5-5-5-5v3H3v4h7z"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6v-3h6V6h-6z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M3 21a9 9 0 0 1 18 0z"/>',
    list: '<path d="M9 5h12v2H9zm0 6h12v2H9zm0 6h12v2H9zM3 5h3v2H3zm0 6h3v2H3zm0 6h3v2H3z"/>',
    plus: '<path d="M10.5 3h3v7.5H21v3h-7.5V21h-3v-7.5H3v-3h7.5z"/>',
    refresh: '<path d="M20 4v7h-7l2.8-2.8A7 7 0 0 0 4.5 11H2a9.5 9.5 0 0 1 16.1-5.9zM4 20v-7h7l-2.8 2.8A7 7 0 0 0 19.5 13H22a9.5 9.5 0 0 1-16.1 5.9z"/>',
    house: '<path d="m12 2 10 8v12h-7v-7H9v7H2V10z"/>',
    trophy: '<path d="M7 3h10v3h5v3a6 6 0 0 1-5.2 5.9A6 6 0 0 1 13 17v3h5v2H6v-2h5v-3a6 6 0 0 1-3.8-2.1A6 6 0 0 1 2 9V6h5zm-3 5v1a4 4 0 0 0 3 3.9V8zm16 0h-3v3.9A4 4 0 0 0 20 9z"/>',
    "plus-circle": '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1.5 5v3.5H17v3h-3.5V17h-3v-3.5H7v-3h3.5V7z"/>',
    "user-round": '<circle cx="12" cy="8" r="4.5"/><path d="M3 21a9 9 0 0 1 18 0z"/>',
    medal: '<path d="M12 2a6 6 0 0 0-3.4 10.9L7 22l5-2.8 5 2.8-1.6-9.1A6 6 0 0 0 12 2"/>',
    wallet: '<path d="M4 4h16a2 2 0 0 1 2 2v2H4a2 2 0 0 0-2 2v8a3 3 0 0 0 3 3h15a2 2 0 0 0 2-2V9H5a1 1 0 0 1-1-1z"/><path d="M16 13h5v4h-5a2 2 0 0 1 0-4"/>',
    search: '<path d="M10.8 2a8.8 8.8 0 1 0 5.4 15.7l5.1 5.1 1.4-1.4-5.1-5.1A8.8 8.8 0 0 0 10.8 2m0 2a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6"/>',
    settings: '<path d="M10 2.8h4l.7 2.4c.7.2 1.3.6 1.9 1l2.4-.6 2 3.5-1.7 1.8a7 7 0 0 1 0 2.2l1.7 1.8-2 3.5-2.4-.6a8 8 0 0 1-1.9 1l-.7 2.4h-4l-.7-2.4a8 8 0 0 1-1.9-1l-2.4.6-2-3.5 1.7-1.8a7 7 0 0 1 0-2.2L3 9.1l2-3.5 2.4.6a8 8 0 0 1 1.9-1z"/><circle cx="12" cy="12" r="3.2"/>',
    bell: '<path d="M12 2a6 6 0 0 0-6 6c0 7-3 7-3 9h18c0-2-3-2-3-9a6 6 0 0 0-6-6m-2 18h4a2 2 0 0 1-4 0"/>',
    "message-circle": '<path d="M21 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.7A8.5 8.5 0 1 1 21 11.5Z"/>'
  };
  const editIconPath = '<path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>';
  const lockIconPath = '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>';
  const shieldCheckPath = '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>';
  filled.settings = outline.settings;
  outline.edit = editIconPath; filled.edit = editIconPath;
  outline.lock = lockIconPath; filled.lock = lockIconPath;
  outline["shield-check"] = shieldCheckPath; filled["shield-check"] = shieldCheckPath;
  outline["sliders-horizontal"] = '<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/>';
  filled["sliders-horizontal"] = '<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/>';
Object.freeze(outline); Object.freeze(filled);
export const icon = function (name) {
  const normalMarkup = outline[name] || outline.grid;
  const filledMarkup = filled[name] || normalMarkup;
  return '<svg class="icon icon-dual" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="icon-outline">' + normalMarkup + '</g><g class="icon-filled" fill="currentColor" stroke="none">' + filledMarkup + '</g></svg>';
};

const paths = {
    house: ['<path d="M3.5 10.3c0-1.9 1.1-3.4 3-4.6l3.7-2.3a3.4 3.4 0 0 1 3.6 0l3.7 2.3c1.9 1.2 3 2.7 3 4.6v5.9a4.5 4.5 0 0 1-4.5 4.5H8a4.5 4.5 0 0 1-4.5-4.5z"/><path d="M9.3 17.6h5.4"/>','<path fill-rule="evenodd" d="M2.5192 7.82274C2 8.77128 2 9.91549 2 12.2039V13.725C2 17.6258 2 19.5763 3.17157 20.7881C4.34315 22 6.22876 22 10 22H14C17.7712 22 19.6569 22 20.8284 20.7881C22 19.5763 22 17.6258 22 13.725V12.2039C22 9.91549 22 8.77128 21.4808 7.82274C20.9616 6.87421 20.0131 6.28551 18.116 5.10812L16.116 3.86687C14.1106 2.62229 13.1079 2 12 2C10.8921 2 9.88939 2.62229 7.88403 3.86687L5.88403 5.10813C3.98695 6.28551 3.0384 6.87421 2.5192 7.82274ZM9 17.25C8.58579 17.25 8.25 17.5858 8.25 18C8.25 18.4142 8.58579 18.75 9 18.75H15C15.4142 18.75 15.75 18.4142 15.75 18C15.75 17.5858 15.4142 17.25 15 17.25H9Z"/>'],
    crown: ['<path d="m3 7 5 4 4-7 4 7 5-4-2 12H5z"/><path d="M5.5 19h13"/>','<path d="M2.5 6.4a1 1 0 0 1 1.6-.5L8 9.1l3.1-5.5a1 1 0 0 1 1.8 0L16 9.1l3.9-3.2a1 1 0 0 1 1.6.9l-2.1 12A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.4-1.2z"/>'],
    chat: ['<path d="M7 3.8h10a3 3 0 0 1 3 3v8.6a3 3 0 0 1-3 3h-3.1l-4 3v-3H7a3 3 0 0 1-3-3V6.8a3 3 0 0 1 3-3z"/><path d="M8 8.5v4M12 7v7M16 9.5v2"/>','<path fill-rule="evenodd" d="M7 3h10a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-3l-4.5 3v-3H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm.1 5v5h1.8V8Zm4-1.5v8h1.8v-8Zm4 2.5v3h1.8V9Z"/>'],
    profile: ['<circle cx="12" cy="7.3" r="3.7"/><path d="M20 18.3c0 2-3.6 3.1-8 3.1s-8-1.1-8-3.1 3.6-4.6 8-4.6 8 2.6 8 4.6z"/>','<circle cx="12" cy="7" r="4.3"/><path d="M21 18.4c0 2.6-4 3.6-9 3.6s-9-1-9-3.6c0-3.3 4-5.4 9-5.4s9 2.1 9 5.4z"/>'],
    plus: ['<path d="M12 5v14M5 12h14"/>','<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.5"/>']
  };
Object.freeze(paths);
export function dockIcon(name) {
  const shapes=paths[name]||paths.house;
  return '<svg class="icon icon-dual rich-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="icon-outline">'+shapes[0]+'</g><g class="icon-filled" fill="currentColor" stroke="none">'+shapes[1]+'</g></svg>';
}

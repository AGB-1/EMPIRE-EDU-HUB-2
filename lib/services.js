/* Shared by the site API (functions/api/*.js).
   ICONS = the built-in icon choices shown in admin.html. Each is the inside of a 24x24 SVG.
   DEFAULT_SERVICES = your original 7 services. They show until you change anything in admin. */

export const ICONS = {
  document:  '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  chat:      '<path d="M4 5h16v11H9l-5 4z"/>',
  cap:       '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>',
  card:      '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>',
  clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 14l2 2 4-4"/>',
  building:  '<path d="M4 21V8l8-5 8 5v13M9 21v-6h6v6"/>',
  globe:     '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  book:      '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M9 8h6"/>',
  phone:     '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  laptop:    '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 20h20"/>',
  print:     '<path d="M7 9V3h10v6M7 17H4v-6h16v6h-3"/><rect x="7" y="14" width="10" height="7"/>',
  passport:  '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="11" r="3"/><path d="M9 17h6"/>',
  plane:     '<path d="M3 11l18-7-7 18-3-8z"/>',
  shield:    '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
  star:      '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.2 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  money:     '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5C9.5 8.4 10.6 8 12 8s2.5.6 2.5 1.7c0 2.3-5 1.2-5 3.6 0 1.1 1.1 1.7 2.5 1.7s2.5-.5 2.5-1.7"/>',
  people:    '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 0 1 0 6M18 14c2 .6 3 2.6 3 6"/>'
};

export const COLORS = ["green", "gold", "teal", "orange"];

export const DEFAULT_SERVICES = [
  { id: "s1", title: "JAMB and SSCE registration",               icon: "document",  color: "green"  },
  { id: "s2", title: "Educational consultations",                icon: "chat",      color: "gold"   },
  { id: "s3", title: "Post-UTME registration",                   icon: "cap",       color: "teal"   },
  { id: "s4", title: "Online payment",                           icon: "card",      color: "orange" },
  { id: "s5", title: "JAMB services",                            icon: "clipboard", color: "green"  },
  { id: "s6", title: "CAC registration",                         icon: "building",  color: "gold"   },
  { id: "s7", title: "General digital and registration services", icon: "globe",     color: "teal"   }
];

/* Turn a stored service into what the website needs. */
export function shape(s) {
  const out = { id: s.id, title: s.title, color: COLORS.includes(s.color) ? s.color : "green" };
  if (s.img) out.img = s.img;
  else if (s.emoji) out.emoji = s.emoji;
  else out.svg = ICONS[s.icon] || ICONS.globe;
  return out;
}

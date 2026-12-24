// UI state that is not persisted.
export const state = {
  user: null,
  authPending: false,
  page: 'home',
  tech: null,
  project: null,
  career: null,
  authMode: 'sign_up',
  advisorQuestion: '',
  advisorAnswer: '',
  advisorLoading: false,
  syncStatus: 'idle', // idle | pending | synced | error
  mapView: 'map', // map | list
  mapTiers: ['core', 'recommended', 'optional'], // tiers shown on the roadmap
  mapFocus: null, // technology id to bring into view on the map (#roadmap/<id>)
  stats: { status: 'idle', days: 30, data: null }, // owner-only usage stats (#stats)
  publicProfile: { handle: null, status: 'idle', data: null }, // the profile shown at /u/?h=
  ownProfile: { userId: null, status: 'idle', data: null }, // the signed-in learner's own public_profiles row
  openDetails: new Set(), // <details data-keep="…"> sections the learner opened, kept open across re-renders
  justEarned: null, // { name, from }: the patch to play the "earned" animation once, and its status before the save
};

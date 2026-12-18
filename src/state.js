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
};

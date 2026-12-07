/* One place for everything that changes between environments. */
export const CONFIG = {
  /* The guide's model. Upgrading is this one line. Used by the server route (see ../server/), never called from the browser. */
  GUIDE_MODEL: 'claude-sonnet-5-5',
  /* Breath pacing, breaths per minute. Resonance breathing is usually near 5.5 to 6. */
  PACE_DEFAULT: 5.5, PACE_MIN: 4.5, PACE_MAX: 6.5,
  /* Share of each breath spent breathing in. A guess: 4 parts in, 6 parts out, a common resonance pattern. */
  INHALE_SHARE: 0.4,
  BREATHE_SECONDS: 180,
  MEASURE_SECONDS: 30,
  /* Backend for optional accounts: the Atlas Supabase project, which Breathing Room shares (its own table, br_state). The key is the browser-safe publishable key. */
  SUPABASE_URL: 'https://oktvhewcxuencrmfsdda.supabase.co', SUPABASE_ANON_KEY: 'sb_publishable_AS5g2_Xaxr6IPp8CCwYfaQ_8g1QirJN',
  HELPLINE_URL: 'https://findahelpline.com',
  /* Where reminders link back to. Empty: the page's own address. Set this to the live URL once deployed. */
  APP_URL: 'https://breathing-room-five.vercel.app',
  PREVIEW_URL: 'https://claude.ai/artifact/Vg9siHZYCaKieeoktATnHw',
  /* Server route for the guide on the live site (Vercel function in ../api/guide.js). */
  GUIDE_ROUTE: '/api/guide',
  /* Anonymous usage counts (js/events.js), sent to the br_events table. Set to false to switch them off. */
  EVENTS: true, APP_V: '0.5.0',
  /* The price the app asks about after a person's third step, in dollars a month. */
  PRICE_MONTH: 9,
  /* A payment link (for example a Stripe Payment Link with a 7-day trial). Empty: the app only asks, it does not sell. */
  CHECKOUT_URL: ''
};

// Where people get the phone apps.
//
// THIS IS THE ONLY PLACE TO CHANGE WHEN AN APP REACHES A STORE: put its store address between the quotes, save, done.
// Every page, every button and every QR code follows by itself, in all four languages.
//   play:     'https://play.google.com/store/apps/details?id=…'
//   appstore: 'https://apps.apple.com/app/id…'
// Fill it in only when EVERYBODY can see the app there, not while it is still being tested: until then the store page
// says "not found". Empty ('') means "not in this store yet": Android gets the file from this website, and the iPhone
// button says "soon".
window.hamsooApps = {
  // Karobar, for shops. Google Play: https://play.google.com/store/apps/details?id=af.pos.kassensystem
  'karobar': { play: '', appstore: '' },

  // Dastarkhan POS, the till on the tablets of waiters and kitchen (af.dastarkhan.pos)
  'dastarkhan-pos': { play: '', appstore: '' },

  // Dastarkhan: Food & Hotels, the app for guests. Google Play: https://play.google.com/store/apps/details?id=af.dastarkhan.customer
  'dastarkhan': { play: '', appstore: '' },

  // Abad Bazar, building materials. Google Play: https://play.google.com/store/apps/details?id=com.abadbazar.app
  'abad-bazar': { play: '', appstore: '' }
};

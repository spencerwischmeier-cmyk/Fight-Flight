// The second half of the play test (tools/playtest.chrome.mjs): the fight in free flight, the same route with a
// stand-in controller through the menu ring, a little by keyboard, and a lost picture. A run of its own, so that
// neither half holds the one browser for long.
// usage: node tools/play2test.chrome.mjs [prefix for screenshots, default shots/play]
process.env.PLAY_PART = '2';
await import('./playtest.chrome.mjs');

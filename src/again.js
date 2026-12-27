// A script that did not come, asked for once more: a browser may remember that and never ask again under the same name, hence the number. `file`: its place in src/.
// (A player's page starts the joined files of game/, where a script has another name: index.html has the list.)
export const again = (file, n) => import(new URL(`${globalThis.__joined ? 'game/' + globalThis.__joined.at[file] : 'src/' + file}?again=${n}`, document.baseURI).href);

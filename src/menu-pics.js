// The photographs behind the pages of the menus, by name ("cold-morning", "sky-dusk", "rival-tollgate"). `ART` (src/shell.js) lists the files there are: a large new one, art/pic2-<name>.webp, takes the
// place of art/pic-<name>.webp behind a page as soon as it stands in that list, and the small one goes on serving the strip of skies and the button. Nothing else has to be told of it.
import { ART } from './shell.js';
const files = new Set(ART.map(f => f.replace(/^.*\//, '').replace(/\.\w+$/, '')));
// (a picture taken anew has a -2 after its name, then a -3, or a phone that keeps the old one would go on showing it)
const as = name => { for (const n of [4, 3, 2]) if (files.has(`pic-${name}-${n}`)) return `${name}-${n}`; return name; };
const has = name => files.has(`pic2-${name}`) || files.has(`pic-${name}`);
export const hasPic = name => has(as(name));
const fileOf = (name, small) => `art/${files.has(`${small ? 'pic' : 'pic2'}-${name}`) ? (small ? 'pic' : 'pic2') : files.has(`pic-${name}`) || !files.has(`pic2-${name}`) ? 'pic' : 'pic2'}-${name}.webp`;
export const picOf = (name, small = false) => fileOf(as(name), small);
export const skyPic = (sky, small = false) => picOf(`sky-${sky && hasPic(`sky-${sky}`) ? sky : 'dusk'}`, small);

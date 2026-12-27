// The photographs behind the pages of the menus, by name ("cold-morning", "sky-dusk", "rival-tollgate"). `ART` (src/shell.js) lists the files there are: a large new one, art/pic2-<name>.webp, takes the
// place of art/pic-<name>.webp behind a page as soon as it stands in that list, and the small one goes on serving the strip of skies and the button. Nothing else has to be told of it.
import { ART } from './shell.js';
const files = new Set(ART.map(f => f.replace(/^.*\//, '').replace(/\.\w+$/, '')));
export const hasPic = name => files.has(`pic2-${name}`) || files.has(`pic-${name}`);
export const picOf = (name, small = false) => `art/${files.has(`${small ? 'pic' : 'pic2'}-${name}`) ? (small ? 'pic' : 'pic2') : files.has(`pic-${name}`) || !files.has(`pic2-${name}`) ? 'pic' : 'pic2'}-${name}.webp`;
export const skyPic = (sky, small = false) => picOf(`sky-${sky && hasPic(`sky-${sky}`) ? sky : 'dusk'}`, small);

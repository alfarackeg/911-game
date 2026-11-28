import '@fontsource/cairo/arabic-400.css';
import '@fontsource/cairo/arabic-600.css';
import '@fontsource/cairo/arabic-700.css';
import '@fontsource/cairo/latin-600.css';
import '@fontsource/cairo/latin-800.css';
import '@fontsource/cairo/arabic-800.css';
import '@fontsource/cairo/arabic-900.css';
import '@fontsource/cairo/latin-700.css';
import '@fontsource/cairo/latin-900.css';
import './ui/style.css';
import { Game } from './core/Game';
import { Minigame } from './minigames/Minigame';

// Load the Arabic font before building the world: signs are drawn once to canvas textures.
async function boot() {
  await Promise.all(['700 20px Cairo', '600 20px Cairo', '900 20px Cairo'].map(f => document.fonts.load(f, 'مرحبا abc')))
    .catch(() => {});
  const game = new Game(document.getElementById('game') as HTMLCanvasElement);
  Object.assign(window, { game, Minigame }); // handy for debugging/tests
}
boot();

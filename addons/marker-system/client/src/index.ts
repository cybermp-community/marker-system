import { greeting } from 'gangwar-markers-shared';

console.log('[markers] client initialized');

mp.game.onGameLoaded(() => {
  console.log(greeting());
});

// Prints a game as save text: a winter somebody survived. Used by the phone check to test carrying on past it.
import { step } from '../src/game';
import { play } from './bots/bots';

for (let i = 0; i < 50; i += 1) {
  const s = play('careful', `save-${i}`);
  if (step(s, { type: 'govern' }).state !== s) {
    process.stdout.write(JSON.stringify(s));
    break;
  }
}

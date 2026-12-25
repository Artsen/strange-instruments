// The short cards that teach the game, each shown once, at the moment it first matters.
// Pure text and rules: the page draws them. `at` names the part of the screen to point to.

// Shown one after another before the first step.
export const OPENING = [
  { at: 'doors', title: 'It has already guessed', text: 'Before every step it picks one of these ways and locks it in. Go a different way from its guess and you get paid.' },
  { at: 'blood', title: 'If it guessed right, it bites', text: 'A bite costs you 1 blood. Run out and the run is over. You get some back after every floor.' },
  { at: 'goal', title: 'If it guessed wrong, you score', text: 'That is called a slip. What it pays fills this bar, and a full bar clears the floor.' }
];

// The one card to show right now, or null. `told` holds the ids already shown.
// S is the run; `pay` is what slipping right now would score; `curse` is this floor's curse.
export function nextTip(S, told, { pay = 0, curse = null, heal = 0, short = String } = {}) {
  const moves = S.moves, last = moves[moves.length - 1], hidden = S.omens.includes('shut');
  if (S.phase === 'draft') return told.draft ? null : { id: 'draft', at: 'picks', title: 'Choose one', text: 'Upgrades last until this run ends, and most of them stack. If you are low on blood, take the heal instead.' };
  if (S.phase !== 'play') return null;
  if (!told.sure && moves.length >= 1 && !hidden) return { id: 'sure', at: 'read', title: 'This is the trick', text: 'This is how sure it is. The surer it is, the more a slip pays. So go the same way a few times and let it bite. You are buying a bigger payday.' };
  if (!told.break && told.sure && !hidden && S.p >= 0.88) {
    let run = 0; for (let i = moves.length - 1; i >= 0 && moves[i].m === last.m; i--) run++;
    const side = ['left', 'right', 'through'][last.m];
    return { id: 'break', at: 'doors', title: 'Now break it', text: `It is ${Math.round(S.p * 100)}% sure of you. ${run > 1 ? `You have gone ${side} ${run} times in a row, so go the other way.` : 'Do the opposite of what you have been doing.'} If that slips past it, you score ${short(pay)}.` };
  }
  if (!told.curse && curse) return { id: 'curse', at: 'omen', title: 'This floor is cursed', text: `${curse.name}: ${curse.text} It ends when you clear the floor.` };
  if (!told.narrow && S.omens.includes('narrow')) return { id: 'narrow', at: 'omen', title: 'Going one way costs extra here', text: 'Try left, right, left, right. It learns that pattern too, just more slowly. When it is sure, repeat a side to break it.' };
  if (!told.onto && S.floor >= 4) return { id: 'onto', at: 'read', title: 'It is onto you', text: 'From here on it remembers how sure it was each time you broke its guess. Do not always turn at the same number. If its number suddenly drops, it suspects you.' };
  if (!told.low && S.blood <= 7) return { id: 'low', at: 'blood', title: 'You are running low', text: pay >= S.target - S.score ? `One slip clears this floor, and that heals ${heal}. Make it count.` : `Small slips will not save you now. Let it get sure, then break it once. Clearing the floor heals ${heal}.` };
  return null;
}

export const TEETH = { id: 'teeth', at: 'altar', title: 'Spend your teeth', text: 'You get teeth for clearing floors, and for slipping when it was 90% sure or more. What you buy here lasts for every run.' };

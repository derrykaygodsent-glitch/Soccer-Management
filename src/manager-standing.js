/* How well known a manager already is, before a ball is kicked.

   The game can only honestly read what the man has already done, so this is the one place
   where "nobody has heard of him" is decided: by the career he had before the door opened.
   A former international is a name in the game; a former professional is known nationally;
   a community coach is known around his own pitches; a corporate official is nobody at all.
   Age sharpens a footballing background and does nothing for the rest.

   The number is stored as media.reputation (0-100) because that is the field the press desk,
   the manager profile and the staff desk already read. The band is the words the player sees. */
(function (g) {
  'use strict';
  const BACKGROUND = {
    'Former international': { score: 82, played: true, note: 'Capped at the highest level: the press know the face before the badge.' },
    'Former footballer': { score: 58, played: true, note: 'A professional career behind him, and a name the game already knows.' },
    'Community coach': { score: 30, played: false, note: 'Known on his own pitches, unknown past the district boundary.' },
    'Corporate official': { score: 12, played: false, note: 'No football record at all: the game has never had a reason to know him.' },
    'Unemployed': { score: 8, played: false, note: 'No record, no club, no name in the game yet.' }
  };
  const UNKNOWN = { score: 12, played: false, note: 'No football record on file.' };
  /* The four bands the player is told about, coldest first. */
  const BANDS = [
    { id: 'international', at: 75, label: 'Known internationally' },
    { id: 'national', at: 50, label: 'Known nationally' },
    { id: 'local', at: 25, label: 'Known locally' },
    { id: 'unknown', at: 0, label: 'Not known in football' }
  ];
  const clamp = v => Math.max(1, Math.min(100, Math.round(v)));
  const bandOf = score => BANDS.find(b => score >= b.at) || BANDS[BANDS.length - 1];
  function of(profile) {
    const row = BACKGROUND[profile?.job] || UNKNOWN;
    const age = Number(profile?.age) || 30;
    /* Ten years past thirty is worth a few points to a man who played, and nothing to a man who did not. */
    const years = row.played ? Math.min(8, Math.max(0, Math.round((age - 32) / 4))) : 0;
    const score = clamp(row.score + years);
    const band = bandOf(score);
    return { score, band: band.id, label: band.label, note: row.note };
  }
  /* What the press say about him on the day he is appointed. The bands say who knows him;
     these say what the people who know him make of the appointment. */
  function knownAs(score) {
    const band = bandOf(clamp(score)).id;
    return {
      international: {
        label: 'a name the whole game knows',
        press: 'A career at the very top of the game, and now a dugout. The world will watch how it goes.',
        supporters: 'We know exactly who this is. That is the reason to believe, and the reason to worry.',
        patience: ''
      },
      national: {
        label: 'a name from a playing career',
        press: 'Known from a playing career and untested in a dugout. The name buys a month of goodwill, and no more.',
        supporters: 'We watched that playing career. Now we will watch the work.',
        patience: ''
      },
      local: {
        label: 'known around the district pitches',
        press: 'A coach out of the district game, rated on the pitches around it and unknown past them. Nobody outside that town can say what the work looks like.',
        supporters: 'Local football rates this coach. We have not seen it at this level.',
        patience: 'We will give you the first month,'
      },
      unknown: {
        label: 'a name the game does not know',
        press: 'There is no record to read. The board has handed a season to a manager nobody in football can name.',
        supporters: 'None of us can say we know the name. That is not the same as saying it cannot be done.',
        patience: 'We will give you the first month,'
      }
    }[band];
  }
  const api = { BACKGROUND, BANDS, bandOf, of, knownAs };
  g.TLManagerStanding = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);

const { test } = require('node:test'),
  a = require('node:assert/strict');

const Story = require('../src/match-story.js');
const Reports = require('../src/office-reports.js');

/* A match in the shape the engine leaves at full time: two teams with their
   stat lines, a possession split in ticks, and the events the whistle kept.
   The numbers are small and checkable by hand. */
function played(opts = {}) {
  const teams = [
    {
      score: 1,
      stats: { shots: 9, onTarget: 4, xG: 1.05, passes: 220, passWon: 158, tackles: 14, fouls: 11, corners: 3, offsides: 0, saves: 3, yellow: 2, red: 0 },
      players: [
        { name: 'Arda Duran', pos: 'GK', appeared: true, rating: 7.1, stats: { saves: 3 } },
        { name: 'Yannick Weiss', pos: 'FW', appeared: true, rating: 7.8, stats: { goals: 1, assists: 0 } },
        { name: 'Joel Lindgren', pos: 'DC', appeared: true, rating: 5.4, stats: { goals: 0, assists: 0 } }
      ]
    },
    {
      score: 2,
      stats: { shots: 8, onTarget: 4, xG: 1.62, passes: 240, passWon: 176, tackles: 12, fouls: 15, corners: 2, offsides: 2, saves: 3, yellow: 1, red: 1 },
      players: [
        { name: 'Dani Lombardi', pos: 'MC', appeared: true, rating: 9.2, stats: { goals: 2, assists: 0 } },
        { name: 'Elias Torres', pos: 'FW', appeared: true, rating: 7.4, stats: { goals: 0, assists: 1 } }
      ]
    }
  ];
  if (opts.goals === false) {
    teams[0].score = 0; teams[1].score = 0;
    teams.forEach(t => { t.stats.shots = 6; t.stats.onTarget = 1; t.players.forEach(p => { p.stats.goals = 0; }); });
  }
  return {
    phase: 'fulltime',
    possTime: [2642.1, 2855.4],
    teams,
    events: opts.goals === false
      ? [{ type: 'yellow', minute: 31, team: 0, player: { name: 'Joel Lindgren' } }]
      : [
        { type: 'goal', minute: 11, team: 0, player: { name: 'Yannick Weiss' } },
        { type: 'pen', minute: 34, team: 1, player: { name: 'Dani Lombardi' } },
        { type: 'penscore', minute: 34, team: 1, player: { name: 'Dani Lombardi' } },
        { type: 'yellow', minute: 46, team: 0, player: { name: 'Joel Lindgren' } },
        { type: 'red', minute: 71, team: 0, player: { name: 'Joel Lindgren' } },
        { type: 'goal', minute: 76, team: 1, player: { name: 'Dani Lombardi' } },
        { type: 'sub', minute: 80, team: 0, player: { name: 'Yannick Weiss' } }
      ]
  };
}
const fixture = { team: 'Vasmark', host: 'Nordhavn', key: 'k1', day: 40, own: 0, competition: 'District league' };
const prose = story => story.paragraphs.join(' ');

test('a match report is several paragraphs of analysis, not a summary', () => {
  const story = Story.write(fixture, played(), { manager: 'Marco Silvestri', venue: 'Dock Road' });
  a.ok(story, 'a story is written');
  a.ok(story.paragraphs.length >= 5 && story.paragraphs.length <= 7, `4–7 paragraphs (got ${story.paragraphs.length})`);
  a.ok(prose(story).length > 500, 'the report has body to it');
  a.ok(story.deck.length > 20, 'a standfirst that says more than the score');
});

test('every figure in the report comes from the match', () => {
  const story = Story.write(fixture, played(), { venue: 'Dock Road' });
  a.deepEqual(story.numbers.find(([label]) => label === 'Attempts'), ['Attempts', 9, 8]);
  a.deepEqual(story.numbers.find(([label]) => label === 'Possession'), ['Possession', '48%', '52%']);
  a.deepEqual(story.numbers.find(([label]) => label === 'Pass accuracy'), ['Pass accuracy', '72%', '73%']);
  a.equal(story.venue, 'Dock Road');
  a.ok(/11 minutes/.test(prose(story)), 'the opening goal keeps its minute');
  a.ok(/71 minutes/.test(prose(story)), 'the sending off keeps its minute');
  a.equal(story.star.name, 'Dani Lombardi', 'the star is the best rating on the pitch');
  a.ok(story.ratings.every(r => typeof r.rating === 'number'), 'ratings are numbers');
});

test('the minute list is the events, once each', () => {
  const story = Story.write(fixture, played(), {});
  a.deepEqual(story.moments.map(m => m.minute), [11, 34, 71, 76], 'a scored penalty is one moment, not two');
  a.equal(story.moments.find(m => m.minute === 34).kind, 'pen');
  a.equal(story.moments.find(m => m.minute === 71).kind, 'red');
  a.ok(!story.moments.some(m => m.minute === 80), 'substitutions stay off the page');
});

test('the same fixture reads the same way twice', () => {
  const one = Story.write(fixture, played(), { venue: 'Dock Road' });
  const two = Story.write(fixture, played(), { venue: 'Dock Road' });
  a.deepEqual(one, two);
});

test('a ground nobody named is not invented', () => {
  const story = Story.write(fixture, played(), {});
  a.equal(story.venue, '');
  a.ok(!/ at /.test(story.paragraphs[0]), 'no venue clause without a venue');
  const named = Story.write(fixture, played(), { venue: 'Home ground' });
  a.ok(!/Home ground/.test(prose(named)), 'a placeholder is not a place');
});

test('a goalless draw says so, and keeps both clean sheets', () => {
  const story = Story.write(fixture, played({ goals: false }), {});
  a.ok(story, 'a 0-0 still gets a report');
  a.ok(/took a point each|no goal|Nothing separated/i.test(prose(story)), 'the report says what happened');
  a.ok(!/kept the clean sheet/.test(prose(story)), 'one side is not credited with both');
  a.equal(story.moments.length, 1, 'the first booking stands in for the goals');
});

test('a match the engine has not recorded produces no story', () => {
  a.equal(Story.write(fixture, null, {}), null);
  a.equal(Story.write(fixture, { teams: [] }, {}), null);
  a.equal(Story.write(fixture, { teams: [{}, {}] }, {}), null, 'a half-built match is no match');
});

test('the office report carries the story and keeps its old shape', () => {
  const report = Reports.match(fixture, played(), null, { manager: 'Marco Silvestri', venue: 'Dock Road' });
  a.ok(report.story, 'the story rides with the report');
  a.equal(report.title, 'Vasmark 1·2 Nordhavn');
  a.equal(report.score.line, '1-2');
  a.ok(report.facts.some(([k, v]) => k === 'Venue' && v === 'Dock Road'), 'the ground is a fact');
  a.ok(report.star && report.star.rating, 'the star man is kept');
  const bare = Reports.match(fixture, played());
  a.ok(bare.story, 'no venue and no manager still produce a story');
  a.ok(!bare.facts.some(([k]) => k === 'Venue'), 'no venue fact without a venue');
  a.ok(!/Home ground/.test(JSON.stringify(bare)), 'no placeholder ground anywhere');
});

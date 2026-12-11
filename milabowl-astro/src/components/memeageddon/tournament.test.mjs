import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  activeMatch,
  createTournament,
  finishMatch,
  nextMatch,
  restoreTournament,
} from './tournament.ts';

function pool(counts) {
  return counts.flatMap((count, owner) =>
    Array.from({ length: count }, (_, index) => ({
      id: `${owner}-${index}`,
      owner: `Owner ${owner}`,
      src: `/image-${owner}-${index}.jpg`,
    }))
  );
}

test('draws enforce the owner cap with no duplicate entrants', () => {
  for (const counts of [
    [1, 1],
    [2, 2],
    [2, 2, 1],
    [4, 3, 2],
    [12, 1, 1, 1, 1, 1],
  ]) {
    const tournament = createTournament(pool(counts), '23-24');
    const entrants = tournament.stages[0].flatMap((match) => match.entrants);
    assert.equal(new Set(entrants).size, entrants.length);
    assert.equal(entrants.length + tournament.excluded, pool(counts).length);
    assert.equal(
      new Set(tournament.memes.map((meme) => meme.owner)).size,
      counts.length
    );
    for (const group of tournament.stages[0]) {
      assert.ok(group.entrants.length >= 2 && group.entrants.length <= 4);
      for (const owner of tournament.memes.map((meme) => meme.owner)) {
        const owned = group.entrants.filter(
          (id) =>
            tournament.memes.find((meme) => meme.id === id).owner === owner
        );
        assert.ok(owned.length <= Math.floor(group.entrants.length / 2));
      }
    }
  }
});

test('a single-owner pool cannot create a fair tournament', () => {
  assert.throws(
    () => createTournament(pool([8]), '23-24'),
    /two different owners/
  );
});

test('all pool sizes reach a final and distinct podium places', () => {
  for (let count = 2; count <= 80; count++) {
    const memes = pool(
      Array.from(
        { length: Math.min(count, 7) },
        (_, owner) => Math.floor(count / 7) + Number(owner < count % 7)
      )
    );
    let tournament = createTournament(memes, '23-24');
    let played = 0;
    while (tournament.phase !== 'celebration') {
      const match = activeMatch(tournament);
      match.entrants.forEach((id, index) => {
        match.scores[id] = index + 1;
      });
      tournament = finishMatch(tournament);
      if (tournament.phase !== 'celebration')
        tournament = nextMatch(tournament);
      assert.ok(++played < 100);
    }
    assert.equal(
      tournament.podium.filter(Boolean).length,
      Math.min(3, memes.length)
    );
    assert.equal(new Set(tournament.podium).size, tournament.podium.length);
  }
});

test('invalid scores and unresolved ties cannot advance', () => {
  const tournament = createTournament(pool([1, 1]), '23-24');
  const match = activeMatch(tournament);
  assert.throws(() => finishMatch(tournament), /Enter votes/);
  match.entrants.forEach((id) => {
    match.scores[id] = 2;
  });
  assert.throws(() => finishMatch(tournament), /tiebreak/);
  assert.equal(
    finishMatch(tournament, match.entrants[0]).podium[0],
    match.entrants[0]
  );
  match.scores[match.entrants[0]] = -1;
  assert.throws(() => finishMatch(tournament), /whole numbers/);
});

test('diverse pools use all entrants, including odd counts', () => {
  for (let first = 1; first <= 12; first++) {
    for (let second = 1; second <= 6; second++) {
      for (let third = 1; third <= 4; third++) {
        const tournament = createTournament(
          pool([first, second, third]),
          '23-24'
        );
        for (const match of tournament.stages[0]) {
          const owners = match.entrants.map(
            (id) => tournament.memes.find((meme) => meme.id === id).owner
          );
          for (const owner of owners)
            assert.ok(
              owners.filter((value) => value === owner).length <=
                Math.floor(owners.length / 2)
            );
        }
        const total = first + second + third;
        assert.equal(
          tournament.memes.length,
          Math.min(total, 2 * (total - Math.max(first, second, third)))
        );
      }
    }
  }
});

test('refresh restores the exact draw and scores, not a fresh shuffle', () => {
  const memes = pool([6, 3, 2, 1]);
  const tournament = createTournament(memes, '23-24');
  activeMatch(tournament).scores[activeMatch(tournament).entrants[0]] = 7;
  assert.deepEqual(
    restoreTournament(JSON.stringify(tournament), { '23-24': memes }),
    tournament
  );
  assert.throws(() => restoreTournament('{}', { '23-24': memes }), /invalid/);
  assert.throws(
    () => restoreTournament(JSON.stringify(tournament), { '23-24': [] }),
    /invalid/
  );
});

test('a group tie accepts only a tied leader after a manual revote', () => {
  const tournament = createTournament(pool([1, 1, 1, 1]), '23-24');
  const match = activeMatch(tournament);
  match.entrants.forEach((id, index) => {
    match.scores[id] = index < 2 ? 5 : 1;
  });
  tournament.phase = 'revote';
  assert.throws(() => finishMatch(tournament), /tiebreak/);
  assert.throws(() => finishMatch(tournament, match.entrants[2]), /tiebreak/);
  const restored = restoreTournament(JSON.stringify(tournament), {
    '23-24': tournament.memes,
  });
  assert.equal(restored.phase, 'revote');
  assert.equal(
    activeMatch(finishMatch(restored, match.entrants[1])).winner,
    match.entrants[1]
  );
});

test('direct selection is saved, validated and confirmed without inventing votes', () => {
  const memes = pool([1, 1, 1, 1]);
  const tournament = createTournament(memes, '23-24');
  const match = activeMatch(tournament);
  match.method = 'selection';
  assert.throws(() => finishMatch(tournament), /Select a meme/);
  match.selection = 'not-an-entrant';
  assert.throws(() => finishMatch(tournament), /Select a meme/);
  assert.throws(
    () => restoreTournament(JSON.stringify(tournament), { '23-24': memes }),
    /invalid/
  );
  match.selection = match.entrants[2];
  const restored = restoreTournament(JSON.stringify(tournament), {
    '23-24': memes,
  });
  assert.equal(activeMatch(restored).selection, match.selection);
  assert.equal(activeMatch(restored).winner, undefined);
  const result = finishMatch(restored);
  assert.equal(activeMatch(result).winner, match.selection);
  assert.deepEqual(Object.values(activeMatch(result).scores), [0, 0, 0, 0]);
  assert.equal(tournament.phase, 'voting');
  tournament.phase = 'revote';
  assert.throws(() => finishMatch(tournament), /Select a meme/);
});

test('selected winners progress through the bronze playoff and final', () => {
  let tournament = createTournament(pool([4, 4, 4, 4]), '23-24');
  let played = 0;
  while (tournament.phase !== 'celebration') {
    const match = activeMatch(tournament);
    match.method = 'selection';
    match.selection = match.entrants[0];
    tournament = finishMatch(tournament);
    if (tournament.phase !== 'celebration') tournament = nextMatch(tournament);
    assert.ok(++played < 20);
  }
  assert.equal(new Set(tournament.podium).size, 3);
  assert.ok(tournament.podium.every(Boolean));
  assert.ok(
    tournament.stages
      .flat()
      .some((match) => match.id === 'bronze' && match.winner)
  );
});

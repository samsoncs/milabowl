export type Meme = { id: string; owner: string; src: string };
export type Match = {
  id: string;
  title: string;
  entrants: string[];
  scores: Record<string, number>;
  method?: 'votes' | 'selection';
  selection?: string;
  winner?: string;
};
export type Tournament = {
  version: 1;
  season: string;
  memes: Meme[];
  excluded: number;
  stages: Match[][];
  stage: number;
  match: number;
  phase: 'voting' | 'revote' | 'result' | 'celebration' | 'podium';
  podium: string[];
  revealed: number;
};

export function shuffle<Value>(values: Value[], random = Math.random): Value[] {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

function makeMatch(title: string, entrants: string[], id: string): Match {
  return {
    id,
    title,
    entrants,
    scores: Object.fromEntries(entrants.map((entrant) => [entrant, 0])),
  };
}

export function createTournament(
  pool: Meme[],
  season: string,
  random = Math.random
): Tournament {
  if (new Set(pool.map((meme) => meme.id)).size !== pool.length) {
    throw new Error('Each meme must have a unique ID.');
  }
  const buckets = new Map<string, Meme[]>();
  for (const meme of shuffle(pool, random)) {
    if (!meme.owner.trim()) throw new Error('Every meme needs an owner.');
    const owner = meme.owner.toLowerCase();
    buckets.set(owner, [...(buckets.get(owner) ?? []), meme]);
  }
  if (buckets.size < 2) {
    throw new Error(
      'At least two different owners are needed for a fair draw.'
    );
  }
  const owners = shuffle([...buckets.keys()], random);
  let count = pool.length;
  while (
    (count % 2 !== 0 && owners.length < 3) ||
    owners.reduce(
      (total, owner) =>
        total + Math.min(buckets.get(owner)!.length, Math.floor(count / 2)),
      0
    ) < count
  ) {
    count--;
  }
  const selected: Meme[][] = owners.map(() => []);
  let remaining = count;
  while (remaining > 0) {
    for (const [index, owner] of owners.entries()) {
      if (
        remaining > 0 &&
        selected[index].length <
          Math.min(buckets.get(owner)!.length, Math.floor(count / 2))
      ) {
        selected[index].push(buckets.get(owner)![selected[index].length]);
        remaining--;
      }
    }
  }
  const sizes: number[] = [];
  for (let left = count; left > 0; ) {
    const size = left === 5 ? 3 : Math.min(4, left);
    sizes.push(size);
    left -= size;
  }
  const source = 0;
  const groupOffset = owners.length + 1;
  const sink = groupOffset + sizes.length;
  const capacity = Array.from({ length: sink + 1 }, () =>
    Array<number>(sink + 1).fill(0)
  );
  selected.forEach((memes, owner) => {
    capacity[source][owner + 1] = memes.length;
    sizes.forEach((_, group) => {
      capacity[owner + 1][groupOffset + group] = 1;
    });
  });
  sizes.forEach((size, group) => {
    capacity[groupOffset + group][sink] = size;
  });
  let assigned = 0;
  let expanded = false;
  while (assigned < count) {
    const parents = Array<number>(sink + 1).fill(-1);
    parents[source] = source;
    const queue = [source];
    for (const node of queue) {
      for (let next = 1; next <= sink; next++) {
        if (parents[next] === -1 && capacity[node][next] > 0) {
          parents[next] = node;
          queue.push(next);
        }
      }
    }
    if (parents[sink] === -1) {
      if (expanded) throw new Error('Unable to build a fair draw.');
      sizes.forEach((size, group) => {
        if (size === 4) {
          owners.forEach((_, owner) => {
            capacity[owner + 1][groupOffset + group]++;
          });
        }
      });
      expanded = true;
      continue;
    }
    for (let node = sink; node !== source; node = parents[node]) {
      capacity[parents[node]][node]--;
      capacity[node][parents[node]]++;
    }
    assigned++;
  }
  const groups = sizes.map((_, group) => {
    const entrants = selected.flatMap((memes, owner) =>
      memes.splice(0, capacity[groupOffset + group][owner + 1])
    );
    return makeMatch(
      count === 2 ? 'Final' : `Group ${group + 1}`,
      shuffle(entrants, random).map((meme) => meme.id),
      count === 2 ? 'final' : `group-${group}`
    );
  });
  const included = new Set(groups.flatMap((group) => group.entrants));
  return {
    version: 1,
    season,
    memes: pool.filter((meme) => included.has(meme.id)),
    excluded: pool.length - count,
    stages: [shuffle(groups, random)],
    stage: 0,
    match: 0,
    phase: 'voting',
    podium: ['', '', ''],
    revealed: 0,
  };
}

export function activeMatch(tournament: Tournament): Match {
  return tournament.stages[tournament.stage][tournament.match];
}

export function finishMatch(
  tournament: Tournament,
  tiebreak?: string
): Tournament {
  if (!['voting', 'revote'].includes(tournament.phase))
    throw new Error('This match is closed.');
  const updated = structuredClone(tournament);
  const match = activeMatch(updated);
  if (match.method === 'selection') {
    if (
      tournament.phase !== 'voting' ||
      !match.selection ||
      !match.entrants.includes(match.selection)
    ) {
      throw new Error(
        'Select a meme from this match before confirming its winner.'
      );
    }
    match.winner = match.selection;
  } else {
    const scores = match.entrants.map((entrant) => match.scores[entrant]);
    if (scores.some((score) => !Number.isSafeInteger(score) || score < 0)) {
      throw new Error('Scores must be nonnegative whole numbers.');
    }
    const highest = Math.max(...scores);
    if (highest === 0) throw new Error('Enter votes before ending the match.');
    const leaders = match.entrants.filter(
      (entrant) => match.scores[entrant] === highest
    );
    if (leaders.length > 1 && (!tiebreak || !leaders.includes(tiebreak))) {
      throw new Error('Select a tied meme after the physical tiebreak.');
    }
    match.winner = leaders.length === 1 ? leaders[0] : tiebreak;
  }
  updated.phase = 'result';
  if (match.id === 'bronze') {
    updated.podium[2] = match.winner!;
    updated.revealed = 1;
  }
  if (match.id === 'final') {
    updated.podium[0] = match.winner!;
    updated.podium[1] = match.entrants.find((id) => id !== match.winner)!;
    updated.phase = 'celebration';
  }
  return updated;
}

export function nextMatch(tournament: Tournament): Tournament {
  if (tournament.phase !== 'result')
    throw new Error('End the current match first.');
  const updated = structuredClone(tournament);
  const currentStage = updated.stages[updated.stage];
  if (updated.match + 1 < currentStage.length) {
    updated.match++;
  } else {
    const winners = currentStage.map((match) => match.winner!);
    let matches: Match[];
    if (currentStage[0].id === 'podium-playoff') {
      const losers = currentStage[0].entrants.filter((id) => id !== winners[0]);
      if (losers.length === 1) {
        updated.podium[2] = losers[0];
        updated.revealed = 1;
      }
      matches = [
        ...(losers.length > 1
          ? [makeMatch('Third-place playoff', losers, 'bronze')]
          : []),
        makeMatch('Final', [updated.stages[0][0].winner!, winners[0]], 'final'),
      ];
    } else if (winners.length === 1) {
      matches = [
        makeMatch(
          'Podium playoff',
          currentStage[0].entrants.filter((id) => id !== winners[0]),
          'podium-playoff'
        ),
      ];
    } else if (winners.length === 2) {
      const losers = currentStage.flatMap((match) =>
        match.entrants.filter((entrant) => entrant !== match.winner)
      );
      if (losers.length === 1) {
        updated.podium[2] = losers[0];
        updated.revealed = 1;
      }
      matches = [
        ...(losers.length >= 2
          ? [makeMatch('Third-place playoff', losers, 'bronze')]
          : []),
        makeMatch('Final', winners, 'final'),
      ];
    } else {
      const bracketSize = 2 ** Math.ceil(Math.log2(winners.length));
      const byes = bracketSize - winners.length;
      matches = winners.slice(0, byes).map((winner, index) => ({
        ...makeMatch('Bye', [winner], `bye-${updated.stage}-${index}`),
        winner,
      }));
      for (let index = byes; index < winners.length; index += 2) {
        matches.push(
          makeMatch(
            winners.length <= 4 ? 'Semifinal' : 'Knockout',
            winners.slice(index, index + 2),
            `knockout-${updated.stage}-${index}`
          )
        );
      }
    }
    updated.stages.push(matches);
    updated.stage++;
    updated.match = 0;
    while (matches[updated.match].winner) updated.match++;
  }
  updated.phase = 'voting';
  return updated;
}

export function restoreTournament(
  serialized: string,
  seasons: Record<string, Meme[]>
): Tournament {
  const saved = JSON.parse(serialized) as Tournament;
  const invalid = () => {
    throw new Error(
      'Saved tournament is invalid or its images are no longer available. Reset to start again.'
    );
  };
  if (
    !saved ||
    saved.version !== 1 ||
    !seasons[saved.season] ||
    !Array.isArray(saved.memes) ||
    saved.memes.length < 2 ||
    !Array.isArray(saved.stages) ||
    saved.stages.length === 0 ||
    !Array.isArray(saved.podium) ||
    saved.podium.length !== 3 ||
    !['voting', 'revote', 'result', 'celebration', 'podium'].includes(
      saved.phase
    ) ||
    !Number.isInteger(saved.stage) ||
    !Number.isInteger(saved.match) ||
    !Number.isInteger(saved.revealed) ||
    saved.revealed < 0 ||
    saved.revealed > 3 ||
    !Number.isSafeInteger(saved.excluded) ||
    saved.excluded < 0
  )
    invalid();
  const available = new Map(
    seasons[saved.season].map((meme) => [meme.id, meme])
  );
  if (saved.memes.some((meme) => !meme || !available.has(meme.id))) invalid();
  saved.memes = saved.memes.map((meme) => available.get(meme.id)!);
  const ids = new Set(saved.memes.map((meme) => meme.id));
  if (ids.size !== saved.memes.length) invalid();
  for (const stage of saved.stages) {
    if (!Array.isArray(stage) || stage.length === 0) invalid();
    for (const match of stage) {
      if (
        !match ||
        typeof match.id !== 'string' ||
        typeof match.title !== 'string' ||
        !Array.isArray(match.entrants) ||
        match.entrants.length === 0 ||
        !match.scores ||
        (match.method !== undefined &&
          !['votes', 'selection'].includes(match.method)) ||
        (match.selection !== undefined &&
          !match.entrants.includes(match.selection)) ||
        new Set(match.entrants).size !== match.entrants.length ||
        match.entrants.some(
          (id) =>
            !ids.has(id) ||
            !Number.isSafeInteger(match.scores[id]) ||
            match.scores[id] < 0
        ) ||
        (match.winner !== undefined && !match.entrants.includes(match.winner))
      )
        invalid();
    }
  }
  if (
    !saved.stages[saved.stage]?.[saved.match] ||
    saved.podium.some((id) => id !== '' && !ids.has(id)) ||
    new Set(saved.podium.filter(Boolean)).size !==
      saved.podium.filter(Boolean).length ||
    (['celebration', 'podium'].includes(saved.phase) &&
      (!saved.podium[0] || !saved.podium[1])) ||
    (['voting', 'revote'].includes(saved.phase) &&
      activeMatch(saved).winner !== undefined) ||
    (!['voting', 'revote'].includes(saved.phase) &&
      activeMatch(saved).winner === undefined)
  )
    invalid();
  return saved;
}

export type Fixture = any;

function latestBy<T extends { minute?: number; value?: number; created_at?: string }>(arr: T[] = []): T | undefined {
  if (!arr.length) return undefined;
  return arr.reduce((a, b) => {
    const at = a.minute ?? 0;
    const bt = b.minute ?? 0;
    if (bt > at) return b;
    // fallback by created_at text if minute is missing
    if (bt === at && b.created_at && (!a.created_at || b.created_at > a.created_at)) return b;
    return a;
  });
}

function splitHomeAway(items: any[] = []) {
  const bySide: Record<'home'|'away', any[]> = { home: [], away: []};
  for (const it of items) {
    const isHome = it?.participant?.meta?.location === 'home' || it?.participant?.id === it?.localteam_id || it?.participant_id === it?.localteam_id;
    const side = isHome ? 'home' : 'away';
    bySide[side].push(it);
  }
  return bySide;
}

function getScore(fix: any, side: 'home'|'away') {
  const scores = (fix?.scores ?? []).filter((s: any) => s?.description === 'CURRENT');
  const bySide = splitHomeAway(scores);
  const pick = latestBy(bySide[side]);
  return pick?.score ?? pick?.goals ?? 0;
}

// Active period minute
function getActiveMinute(fix: any): number {
  const periods = fix?.periods ?? [];
  const active = periods.find((p: any) => p?.is_current) || periods[periods.length-1];
  return Number(active?.minutes ?? active?.minute ?? 0);
}

// Period label
function getPeriodLabel(fix: any): string {
  const periods = fix?.periods ?? [];
  const active = periods.find((p: any) => p?.is_current) || periods[periods.length-1];
  const typeId = active?.type_id;
  if (typeId === 1) return '1T';
  if (typeId === 2) return '2T';
  // Halftime detection
  if (active?.description?.toLowerCase()?.includes('half') && !active?.minutes) return 'HT';
  if (active?.type?.toLowerCase?.()?.includes('half') && !active?.minutes) return 'HT';
  return typeId === 1 ? '1T' : typeId === 2 ? '2T' : '1T';
}

function trendSplit(fix: any, typeId: number) {
  const trends = (fix?.trends ?? []).filter((t: any) => Number(t?.type_id) === Number(typeId));
  const withPart = trends.map((t: any) => {
    // Join participant if available
    const participant = (fix?.participants ?? []).find((p: any) => p?.id === t?.participant_id) || t?.participant;
    return { ...t, participant };
  });
  return splitHomeAway(withPart);
}

function maxTrendByHalf(fix: any, typeId: number, half: 1|2) {
  const trends = (fix?.trends ?? []).filter((t: any) => Number(t?.type_id) === Number(typeId));
  // Determine period ids for each half if available
  const firstHalfIds = new Set((fix?.periods ?? []).filter((p: any) => p?.type_id === 1).map((p: any) => p?.id));
  const secondHalfIds = new Set((fix?.periods ?? []).filter((p: any) => p?.type_id === 2).map((p: any) => p?.id));
  const targetSet = half === 1 ? firstHalfIds : secondHalfIds;
  const filtered = trends.filter((t: any) => !t?.period_id || targetSet.has(t?.period_id));
  const bySide = splitHomeAway(filtered);
  const maxHome = Math.max(0, ...bySide.home.map((t: any) => Number(t?.value ?? 0)));
  const maxAway = Math.max(0, ...bySide.away.map((t: any) => Number(t?.value ?? 0)));
  return { home: maxHome, away: maxAway };
}

function latestValueByType(fix: any, typeId: number) {
  const bySide = trendSplit(fix, typeId);
  const lastHome = latestBy(bySide.home);
  const lastAway = latestBy(bySide.away);
  return { home: Number(lastHome?.value ?? 0), away: Number(lastAway?.value ?? 0) };
}

export function transformFixture(fix: any) {
  const matchName = fix?.name ?? `${fix?.participants?.[0]?.name ?? 'Home'} vs ${fix?.participants?.[1]?.name ?? 'Away'}`;
  const scoreHome = getScore(fix, 'home');
  const scoreAway = getScore(fix, 'away');
  const minute = getActiveMinute(fix);
  const periodLabel = getPeriodLabel(fix);

  const corners = latestValueByType(fix, 34);
  const passesSuccess = latestValueByType(fix, 81);
  const possession = latestValueByType(fix, 45);
  const attacks = latestValueByType(fix, 43);
  const maxDA1 = maxTrendByHalf(fix, 44, 1);
  const maxDA2 = maxTrendByHalf(fix, 44, 2);
  const totalShots = latestValueByType(fix, 42);
  const blockedShots = latestValueByType(fix, 58);
  const crosses = latestValueByType(fix, 98);
  const crossAccuracy = latestValueByType(fix, 99);
  const reds = latestValueByType(fix, 83);

  // Current half minute (avoid divide by zero)
  const timeInHalf = Math.max(1, minute);
  // For speed APPM use current *latest* dangerous attacks by side (type_id 44)
  const daNow = latestValueByType(fix, 44);
  const speedH = Number((daNow.home / timeInHalf).toFixed(2));
  const speedA = Number((daNow.away / timeInHalf).toFixed(2));
  const speedSum = Number((speedH + speedA).toFixed(2));

  const crossBlocked = {
    home: Math.max(0, crosses.home - crossAccuracy.home),
    away: Math.max(0, crosses.away - crossAccuracy.away),
  };

  return {
    matchName,
    scoreHome, scoreAway,
    minute, periodLabel,
    corners, passesSuccess, possession, attacks,
    maxDA1, maxDA2,
    speedH, speedA, speedSum,
    totalShots, blockedShots, crosses, crossAccuracy, crossBlocked, reds
  };
}

export function flattenRow(tf: ReturnType<typeof transformFixture>) {
  return {
    "Match": tf.matchName,
    "Score\nHome": tf.scoreHome,
    "Score\nAway": tf.scoreAway,
    "Time": `${tf.minute}'`,
    "Period": tf.periodLabel,
    "Corners\nHome": tf.corners.home,
    "Corners\nAway": tf.corners.away,
    "Passes\nSuccess H": tf.passesSuccess.home,
    "Passes\nSuccess A": tf.passesSuccess.away,
    "Ball Possession\nHome %": tf.possession.home,
    "Ball Possession\nAway %": tf.possession.away,
    "Attacks\nHome": tf.attacks.home,
    "Attacks\nAway": tf.attacks.away,
    "Max DA (1HT)\nHome": tf.maxDA1.home,
    "Max DA (1HT)\nAway": tf.maxDA1.away,
    "Max DA (2HT)\nHome": tf.maxDA2.home,
    "Max DA (2HT)\nAway": tf.maxDA2.away,
    "Speed APPM\nH": tf.speedH,
    "Speed APPM\nA": tf.speedA,
    "Speed\nAcum": tf.speedSum,
    "Total Shots\nHome": tf.totalShots.home,
    "Total Shots\nAway": tf.totalShots.away,
    "Shot on Target\nHome": tf.totalShots.home, // using 42 as provided (no separate id provided for SOT)
    "Shot on Target\nAway": tf.totalShots.away,
    "Blocked Shots\nHome": tf.blockedShots.home,
    "Blocked Shots\nAway": tf.blockedShots.away,
    "Crosses\nHome": tf.crosses.home,
    "Crosses\nAway": tf.crosses.away,
    "Cross Accuracy\nHome": tf.crossAccuracy.home,
    "Cross Accuracy\nAway": tf.crossAccuracy.away,
    "Crosses blocked\nHome": tf.crossBlocked.home,
    "Crosses blocked\nAway": tf.crossBlocked.away,
    "Red Card\nHome": tf.reds.home,
    "Red Card\nAway": tf.reds.away
  };
}

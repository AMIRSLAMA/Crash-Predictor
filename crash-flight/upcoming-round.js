const NEXT_TARGET = /next|upcoming|prepare|betting|waiting/i;
const EXPLICIT_NEXT_KEYS = ['nextRoundId', 'upcomingRoundId', 'nextRound', 'upcomingRound'];

function firstObject(args) {
  if (Array.isArray(args)) {
    for (const item of args) if (item && typeof item === 'object') return item;
  }
  return args && typeof args === 'object' ? args : {};
}

function findExplicitNextId(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth > 3) return null;
  for (const key of EXPLICIT_NEXT_KEYS) {
    const candidate = value[key];
    if (candidate != null && (typeof candidate === 'string' || typeof candidate === 'number')) return candidate;
    if (candidate && typeof candidate === 'object') {
      const nested = candidate.l ?? candidate.roundId ?? candidate.id;
      if (nested != null) return nested;
    }
  }
  for (const child of Object.values(value)) {
    if (child && typeof child === 'object') {
      const found = findExplicitNextId(child, depth + 1);
      if (found != null) return found;
    }
  }
  return null;
}

function createUpcomingRoundTracker() {
  let state = {
    roundId: null,
    status: 'في انتظار رسالة الجولة القادمة من اللعبة',
    source: null,
    observedAt: null,
    verifiedAt: null
  };

  return {
    observe(target, args, currentRound, receivedAt = new Date().toISOString()) {
      const data = firstObject(args);
      const isUpcomingTarget = NEXT_TARGET.test(target);
      const explicitId = findExplicitNextId(data);
      const candidate = explicitId ?? (target === 'OnBetting' ? (data.l ?? data.roundId ?? data.round ?? null) : null);

      if (isUpcomingTarget && candidate != null) {
        const active = currentRound?.status === 'جارية';
        const explicitNext = explicitId != null;
        if (!active || explicitNext) {
          state = {
            roundId: String(candidate),
            status: 'رقم مرشح من رسالة اللعبة قبل بداية الجولة؛ في انتظار التأكيد',
            source: target,
            observedAt: receivedAt,
            verifiedAt: null
          };
        }
      }

      if (target === 'OnStart') {
        const startedId = data.l ?? data.roundId ?? data.round ?? null;
        if (state.roundId != null && startedId != null) {
          const matches = String(state.roundId) === String(startedId);
          state = {
            ...state,
            status: matches
              ? 'تم التأكيد: الرقم الملتقط قبل البداية هو رقم الجولة التي بدأت'
              : 'لم يتطابق الرقم المرشح مع الجولة التي بدأت؛ ننتظر رسالة جديدة',
            verifiedAt: receivedAt,
            matched: matches
          };
          if (!matches) state.roundId = null;
        } else if (startedId != null) {
          state = {
            roundId: String(startedId),
            status: 'وصل رقم الجولة عند OnStart فقط؛ لم يُلتقط قبل البداية',
            source: 'OnStart',
            observedAt: receivedAt,
            verifiedAt: receivedAt,
            matched: false
          };
        }
      }
      return { ...state };
    },
    getState() { return { ...state }; }
  };
}

module.exports = { createUpcomingRoundTracker };

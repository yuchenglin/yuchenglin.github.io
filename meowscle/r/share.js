// Reads workouts sent from Meowscle and formats them like the app.
// A link carries `#<format>.<base64url raw DEFLATE JSON>`; files are the same JSON, uncompressed.
// Mirrors ios/Meowscle/Logic/SharedWorkout.swift (validation) and BodyPart.dayName (day names).
// Works in the browser (window.MeowscleShare) and Node (require), like sprites.js.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MeowscleShare = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FORMAT = 1;
  const MAX_LINK = 4000;
  const MAX_BYTES = 256 * 1024;
  // Same bounds as SharedWorkout.weights / reps / sets / maxEntries.
  const LIMITS = { weight: 9999, reps: 9999, sets: 999, entries: 100 };
  const FURS = ['tabby', 'orange', 'gray', 'black', 'cream', 'white', 'siamese'];
  const PART_OF = {
    chest: 'upper', back: 'upper', shoulders: 'upper', core: 'upper',
    biceps: 'arms', triceps: 'arms', quads: 'legs', hamstrings: 'legs', adductors: 'legs', calves: 'legs', glutes: 'glutes',
  };
  const PARTS = ['upper', 'arms', 'legs', 'glutes'];
  const PART_COLORS = { upper: '#4a6a96', arms: '#c9a03a', legs: '#5f7f4c', glutes: '#b5503e' };
  const DAY_NAMES = { upper: '上半身日', arms: '手臂日', legs: '腿日', glutes: '腿日' };
  // Library exercises whose reps are seconds (ExerciseKind.timed in Training.swift).
  const TIMED = new Set(['平板支撐', '側棒式']);

  // Text only the web page needs; everything else comes from the app's string catalog (strings.js).
  const WEB_TEXT = {
    'zh-Hant': { open: '用每日喵練打開', get: '下載每日喵練', received: '收到一份訓練紀錄' },
    'zh-Hans': { open: '用每日喵练打开', get: '下载每日喵练', received: '收到一份训练记录' },
    en: { open: 'Open in Meowscle', get: 'Get Meowscle', received: 'A workout for you' },
  };

  class Problem extends Error {
    constructor(kind) {
      super(kind);
      this.kind = kind; // 'unreadable' or 'newerFormat'
    }
  }
  const unreadable = () => new Problem('unreadable');

  function bytesFromBase64URL(text) {
    if (!/^[A-Za-z0-9_-]*$/.test(text)) throw unreadable();
    const base64 = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4);
    return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  }

  async function inflateRaw(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  /** The workout in a link's fragment (without the #). Throws a Problem. */
  async function readFragment(fragment) {
    if (!fragment || fragment.length > MAX_LINK) throw unreadable();
    const dot = fragment.indexOf('.');
    const format = Number(fragment.slice(0, dot));
    if (dot < 1 || !Number.isInteger(format)) throw unreadable();
    if (format > FORMAT) throw new Problem('newerFormat');
    let text;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(await inflateRaw(bytesFromBase64URL(fragment.slice(dot + 1))));
    } catch {
      throw unreadable();
    }
    return readJSON(text);
  }

  function readJSON(text) {
    if (text.length > MAX_BYTES) throw unreadable();
    let raw;
    try {
      raw = JSON.parse(text);
    } catch {
      throw unreadable();
    }
    if (!raw || typeof raw !== 'object' || !Number.isInteger(raw.format)) throw unreadable();
    if (raw.format > FORMAT) throw new Problem('newerFormat');
    return validate(raw);
  }

  const clean = (text) => Array.from(text.trim()).slice(0, 60).join('');
  const isString = (v) => typeof v === 'string';
  const isDate = (v) => isString(v) && !Number.isNaN(Date.parse(v));
  const inRange = (v, lo, hi, integer) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi && (!integer || Number.isInteger(v));
  const muscles = (list) => (Array.isArray(list) ? list.filter((m) => isString(m) && PART_OF[m]) : null);

  /** Same rules as SharedWorkout.validated(): reject what can't be right, drop what isn't understood. */
  function validate(raw) {
    const { workout, cat } = raw;
    if (raw.format < 1 || !isString(raw.owner) || !isDate(raw.sentAt) || !workout || !cat) throw unreadable();
    if (raw.sentBy != null && !isString(raw.sentBy)) throw unreadable();
    const owner = clean(raw.owner);
    const sentBy = raw.sentBy ? clean(raw.sentBy) || null : null;
    if (!owner || !isString(workout.day) || !/^\d{4}-\d{2}-\d{2}$/.test(workout.day) || !isDate(workout.startedAt)
      || !Number.isInteger(workout.durationSeconds) || !Array.isArray(workout.entries)
      || workout.entries.length < 1 || workout.entries.length > LIMITS.entries) throw unreadable();
    const entries = workout.entries.map((e) => {
      if (!e || !isString(e.exercise) || !isString(e.equipment) || !inRange(e.weight, 0, LIMITS.weight)
        || !['kg', 'lb'].includes(e.unit) || !inRange(e.reps, 1, LIMITS.reps, true) || !inRange(e.sets, 1, LIMITS.sets, true)) throw unreadable();
      const primary = muscles(e.primary);
      const secondary = muscles(e.secondary);
      const exercise = clean(e.exercise);
      if (!exercise || !primary || !secondary) throw unreadable();
      // Sets that don't add up are dropped; the entry still reads as reps × sets.
      const perSet = Array.isArray(e.perSet) && e.perSet.length === e.sets
        && e.perSet.every((s) => Array.isArray(s) && s.length === 2 && inRange(s[0], 0, LIMITS.weight) && inRange(s[1], 1, LIMITS.reps, true))
        ? e.perSet.map(([w, r]) => [w, r]) : null;
      const entry = { exercise, equipment: clean(e.equipment), weight: e.weight, unit: e.unit, reps: e.reps, sets: e.sets, primary, secondary };
      return perSet ? { ...entry, perSet } : entry;
    });
    if (!isString(cat.petName) || !isString(cat.fur) || !isString(cat.levels)) throw unreadable();
    return {
      owner,
      sentBy,
      workout: { day: workout.day, durationSeconds: Math.min(Math.max(0, workout.durationSeconds), 24 * 3600), entries },
      cat: {
        petName: clean(cat.petName),
        fur: FURS.includes(cat.fur) ? cat.fur : 'tabby',
        levels: /^[0-3]{4}$/.test(cat.levels) ? cat.levels : '0000',
      },
    };
  }

  // ---------- showing it, like the app ----------

  /** 'en', 'zh-Hant' or 'zh-Hans' for the browser's languages; anything else reads English, like the app. */
  function language(languages) {
    for (const tag of languages) {
      const lower = tag.toLowerCase();
      if (lower.startsWith('zh')) return /hans|-cn|-sg|-my/.test(lower) ? 'zh-Hans' : 'zh-Hant';
      if (lower.startsWith('en')) return 'en';
    }
    return 'en';
  }

  /** Text for one language: catalog lookups (Chinese keys, like the app), plurals and %@ / %lld formats. */
  function texts(strings, lang) {
    const table = (strings && strings[lang]) || {};
    const t = (key) => {
      const value = table[key];
      return typeof value === 'string' ? value : key;
    };
    const format = (key, ...args) => {
      let next = 0;
      return t(key).replace(/%(?:(\d+)\$)?(@|lld)/g, (_, position) => String(args[position ? Number(position) - 1 : next++]));
    };
    const plural = (key, n) => {
      const value = table[key];
      const chosen = value && typeof value === 'object' ? (n === 1 ? value.one : value.other) : t(key);
      return chosen.replace(/%(?:1\$)?lld/, String(n));
    };
    return { lang, t, format, plural, web: WEB_TEXT[lang] };
  }

  const partOf = (entry) => PART_OF[entry.primary[0]] || 'upper';

  /** As in BodyPart.dayName: each entry counts once, for its first primary muscle's part (legs and glutes
   *  together); the most wins, the first in PARTS on a tie. */
  function dayNameKey(entries) {
    const count = { upper: 0, arms: 0, legs: 0, glutes: 0 };
    for (const e of entries) {
      const part = PART_OF[e.primary[0]];
      if (part) count[part === 'glutes' ? 'legs' : part] += 1;
    }
    let top = PARTS[0];
    for (const part of PARTS) if (count[part] > count[top]) top = part;
    return count[top] > 0 ? DAY_NAMES[top] : '訓練';
  }

  const number = (v) => String(Math.round(v * 100) / 100);

  function weightText(entry, tx) {
    return entry.weight > 0 ? `${number(entry.weight)} ${tx.t(entry.unit === 'kg' ? '公斤' : '磅')}` : tx.t('徒手');
  }

  /** Each set as in Fmt.eachSet: "60×5 · 62.5×5 · 65×3", or just reps / seconds without weight. */
  function eachSetText(sets, timed, tx) {
    if (sets.some(([w]) => w > 0)) return sets.map(([w, r]) => `${number(w)}×${r}`).join(' · ');
    const list = sets.map(([, r]) => r).join(' · ');
    return tx.format(timed ? '%@ 秒' : '%@ 下', list);
  }

  function detailText(entry, tx) {
    const timed = TIMED.has(entry.exercise);
    let volume;
    if (entry.perSet) {
      volume = eachSetText(entry.perSet, timed, tx);
    } else if (tx.lang === 'en') {
      const reps = timed ? `${entry.reps} s` : `${entry.reps} ${entry.reps === 1 ? 'rep' : 'reps'}`;
      volume = `${reps} × ${entry.sets} ${entry.sets === 1 ? 'set' : 'sets'}`;
    } else {
      volume = `${entry.reps} ${tx.t(timed ? '秒' : '下')} × ${entry.sets} ${tx.t('組')}`;
    }
    return entry.equipment ? `${entry.equipment}　${volume}` : volume;
  }

  function durationText(seconds, lang) {
    const minutes = Math.max(1, Math.round(seconds / 60));
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (lang === 'en') return h ? `${h} hr${m ? `, ${m} min` : ''}` : `${m} min`;
    const [hr, min] = lang === 'zh-Hans' ? ['小时', '分钟'] : ['小時', '分鐘'];
    return h ? `${h}${hr}${m ? `${m}${min}` : ''}` : `${m}${min}`;
  }

  function dateText(day, lang) {
    const [y, mo, d] = day.split('-').map(Number);
    const locale = { en: 'en-US', 'zh-Hant': 'zh-TW', 'zh-Hans': 'zh-CN' }[lang];
    const date = new Date(2000, mo - 1, d, 12);
    date.setFullYear(y); // new Date() would read years 0–99 as 1900–1999
    return new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric', weekday: 'short' }).format(date);
  }

  function levelsOf(code) {
    const [upper, arms, legs, glutes] = Array.from(code, Number);
    return { upper, arms, legs, glutes };
  }

  return {
    FORMAT, MAX_LINK, PART_COLORS, Problem, readFragment, readJSON, validate, language, texts,
    partOf, dayNameKey, weightText, detailText, durationText, dateText, levelsOf,
  };
});

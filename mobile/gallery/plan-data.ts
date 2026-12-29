/**
 * The engine, wired to its data.
 *
 * rules.json is the rule tables the reference generator reads, copied out of
 * bulker-training-reference-dataset.json v2.2.0 with nothing edited. pool.json is
 * the 314-exercise matrix (pattern x equipment tier x level) built from the CC0
 * open-exercise-illustrations set, with the three calf exercises the set lacks.
 *
 * Both travel inside the bundle, so the plan is built on the phone with no server
 * and no network.
 */
import rules from './plan-rules.json';
import pool from './plan-pool.json';
import exclusions from './plan-injury-exclusions.json';
import { makeEngine } from './plan-engine';

export const engine = makeEngine(rules as any, pool as any, exclusions as any);

/** The same rule tables the engine reads, for the review cadence and its signals. */
export const planRules = rules as Record<string, any>;

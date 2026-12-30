import type { BotScenario } from '../../../src/types/content.ts';
import { ACADEMIC_DEBATE_SCENARIOS } from './academicDebate.ts';
import { DAILY_LIFE_SCENARIOS } from './dailyLife.ts';
import { FINANCE_BUSINESS_SCENARIOS } from './financeBusiness.ts';
import { SPORTS_FITNESS_SCENARIOS } from './sportsFitness.ts';
import { TECH_ENGINEERING_SCENARIOS } from './techEngineering.ts';

export const ALL_BOT_SCENARIOS: BotScenario[] = [
  ...DAILY_LIFE_SCENARIOS,
  ...TECH_ENGINEERING_SCENARIOS,
  ...FINANCE_BUSINESS_SCENARIOS,
  ...SPORTS_FITNESS_SCENARIOS,
  ...ACADEMIC_DEBATE_SCENARIOS,
];

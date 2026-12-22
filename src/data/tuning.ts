/** Constants from mechanics.md. Times are in seconds unless the name says ticks. */
export const TICKS_PER_SECOND = 20;
export const DT = 1 / TICKS_PER_SECOND;
export const LEVEL_SECONDS = 300;
export const LEVEL_TICKS = LEVEL_SECONDS * TICKS_PER_SECOND;
export const FIRST_DAY = 1;
export const LAST_DAY = 24;
export const WARNING_SECONDS = 30;

export const SANTA_SPEED = 4;
export const CHEER_RADIUS = 4;
export const CHEER_BOOST = 1.3;

export const ELF_SPEED = 3;
export const ELF_CARRY = 2;
export const GATHER_SECONDS = 1.5;
export const LOAD_SECONDS = 0.3;
export const MAX_BUILDERS = 3;
export const MAX_GATHERERS = 4;
export const FULL_LOAD_WAIT = 2;
export const HELP_AFTER = 2;
export const SITE_CALLS_AFTER = 3;

export const PATH_AFTER_STEPS = 12;
export const PATH_BOOST = 1.2;
export const DEEP_SNOW_FACTOR = 0.5;

/** Blizzards slow elves down everywhere except on paths. */
export const STORM_SECONDS = 20;
export const STORM_WARNING = 5;
export const STORM_FACTOR = 0.7;
/** Nightmares drift in, sit on a factory and frighten the elves. Only Santa can chase them away. */
export const MARE_SPEED = 2;
export const MARE_RADIUS = 3;
export const MARE_FEAR = 0.5;
export const MARE_FLEES_AFTER = 1;
/** How many toys a late letter adds. */
export const LETTER_TOYS = 4;

/** Enough for a sawmill and the wood in two more buildings. The rest has to be earned. */
export const START_WOOD = 14;
export const INPUT_BATCHES = 3;
export const OUTPUT_LIMIT = 8;
export const DEMOLISH_REFUND = 0.5;
export const CABIN_ELVES = 2;
export const MAX_CABINS = 2;

/** One star for making it, more for having this many seconds left. */
export const STAR_SECONDS_LEFT = [0, 20, 45] as const;

export const HINT_AFTER = 8;
export const STEP_AFTER = 1;

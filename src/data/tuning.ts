/** Constants from mechanics.md. Times are in seconds unless the name says ticks. */
export const TICKS_PER_SECOND = 20;
export const DT = 1 / TICKS_PER_SECOND;
/** A whole year, from 1.1 to 31.12. */
export const YEAR_SECONDS = 300;
export const YEAR_TICKS = YEAR_SECONDS * TICKS_PER_SECOND;
export const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
export const YEAR_DAYS = 365;
/** The first tick of 24.12, the 358th day. Santa flies off, and is back on New Year's Day. */
export const EVE_TICK = Math.ceil((357 / YEAR_DAYS) * YEAR_TICKS);
/** The last call before Christmas Eve. */
export const WARNING_SECONDS = 30;

export const SANTA_SPEED = 4;
/** When fog is as near to Santa as the first number of tiles, it clears as far as the second. */
export const SIGHT_NEAR = 3;
export const SIGHT_FAR = 7;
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
/** Nightmares drift in, sit on a factory and turn everything around them into a nightmare. Only Santa can chase them away. */
export const MARE_SPEED = 2;
/** Elves in the dark do everything at this speed. */
export const DARK_FEAR = 0.5;
/** The dark reaches this many tiles almost at once, and then creeps on. Speeds are in tiles per second. */
export const DARK_START = 3;
export const DARK_RUSH = 1.5;
export const DARK_SPREAD = 0.08;
export const DARK_MAX = 14;
/** When the nightmare has been chased away, the snow heals from the edges in. */
export const DARK_HEAL = 0.15;
/** Around a gloom puddle it never heals. */
export const GLOOM_REACH = 3;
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

/** One star for a full list, and one more for having it full before each of these months. */
export const STAR_MONTHS = [12, 11] as const;

export const HINT_AFTER = 8;
export const STEP_AFTER = 1;

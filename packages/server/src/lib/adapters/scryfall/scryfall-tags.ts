export const SCRYFALL_IS_LAND_CYCLES: Record<string, readonly string[]> = {
  fetchland: [
    "Arid Mesa", "Bloodstained Mire", "Flooded Strand", "Marsh Flats", "Misty Rainforest",
    "Polluted Delta", "Scalding Tarn", "Verdant Catacombs", "Windswept Heath", "Wooded Foothills",
  ],
  shockland: [
    "Blood Crypt", "Breeding Pool", "Godless Shrine", "Hallowed Fountain", "Overgrown Tomb",
    "Sacred Foundry", "Steam Vents", "Stomping Ground", "Temple Garden", "Watery Grave",
  ],
  dual: [
    "Badlands", "Bayou", "Plateau", "Savannah", "Scrubland",
    "Taiga", "Tropical Island", "Tundra", "Underground Sea", "Volcanic Island",
  ],
  checkland: [
    "Clifftop Retreat", "Dragonskull Summit", "Drowned Catacomb", "Glacial Fortress", "Hinterland Harbor",
    "Isolated Chapel", "Rootbound Crag", "Sulfur Falls", "Sunpetal Grove", "Woodland Cemetery",
  ],
  painland: [
    "Adarkar Wastes", "Battlefield Forge", "Brushland", "Caves of Koilos", "Karplusan Forest",
    "Llanowar Wastes", "Shivan Reef", "Sulfurous Springs", "Underground River", "Yavimaya Coast",
  ],
  fastland: [
    "Blackcleave Cliffs", "Blooming Marsh", "Botanical Sanctum", "Concealed Courtyard", "Copperline Gorge",
    "Darkslick Shores", "Inspiring Vantage", "Razorverge Thicket", "Seachrome Coast", "Spirebluff Canal",
  ],
  slowland: [
    "Deathcap Glade", "Deserted Beach", "Dreamroot Cascade", "Haunted Ridge", "Overgrown Farmland",
    "Rockfall Vale", "Shattered Sanctum", "Shipwreck Marsh", "Stormcarved Coast", "Sundown Pass",
  ],
  bondland: [
    "Bountiful Promenade", "Luxury Suite", "Morphic Pool", "Rejuvenating Springs", "Sea of Clouds",
    "Spectator Seating", "Spire Garden", "Training Center", "Undergrowth Stadium", "Vault of Champions",
  ],
  bounceland: [
    "Arid Archway", "Azorius Chancery", "Boros Garrison", "Coral Atoll", "Dimir Aqueduct",
    "Dormant Volcano", "Everglades", "Golgari Rot Farm", "Gruul Turf", "Guildless Commons",
    "Izzet Boilerworks", "Jungle Basin", "Karoo", "Orzhov Basilica", "Rakdos Carnarium",
    "Selesnya Sanctuary", "Simic Growth Chamber",
  ],
  canopyland: [
    "Fiery Islet", "Horizon Canopy", "Nurturing Peatland",
    "Silent Clearing", "Sunbaked Canyon", "Waterlogged Grove",
  ],
  filterland: [
    "Cascade Bluffs", "Cascading Cataracts", "Crystal Quarry", "Darkwater Catacombs", "Desolate Mire",
    "Ferrous Lake", "Fetid Heath", "Fire-Lit Thicket", "Flooded Grove", "Graven Cairns",
    "Mossfire Valley", "Mystic Gate", "Overflowing Basin", "Rugged Prairie", "Shadowblood Ridge",
    "Skycloud Expanse", "Sungrass Prairie", "Sunken Ruins", "Sunscorched Divide", "Twilight Mire",
    "Viridescent Bog", "Wooded Bastion",
  ],
  gainland: [
    "Akoum Refuge", "Bloodfell Caves", "Blossoming Sands", "Dismal Backwater", "Graypelt Refuge",
    "Jungle Hollow", "Jwar Isle Refuge", "Kazandu Refuge", "Rugged Highlands", "Scoured Barrens",
    "Sejiri Refuge", "Swiftwater Cliffs", "Thornwood Falls", "Tranquil Cove", "Wind-Scarred Crag",
  ],
  pathway: [
    "Barkchannel Pathway // Tidechannel Pathway",
    "Blightstep Pathway // Searstep Pathway",
    "Branchloft Pathway // Boulderloft Pathway",
    "Brightclimb Pathway // Grimclimb Pathway",
    "Clearwater Pathway // Murkwater Pathway",
    "Cragcrown Pathway // Timbercrown Pathway",
    "Darkbore Pathway // Slitherbore Pathway",
    "Hengegate Pathway // Mistgate Pathway",
    "Needleverge Pathway // Pillarverge Pathway",
    "Riverglide Pathway // Lavaglide Pathway",
  ],
  scryland: [
    "Temple of Abandon", "Temple of Deceit", "Temple of Enlightenment", "Temple of Epiphany", "Temple of Malady",
    "Temple of Malice", "Temple of Mystery", "Temple of Plenty", "Temple of Silence", "Temple of Triumph",
  ],
  surveilland: [
    "Commercial District", "Elegant Parlor", "Hedge Maze", "Lush Portico", "Meticulous Archive",
    "Raucous Theater", "Shadowy Backstreet", "Thundering Falls", "Undercity Sewers", "Underground Mortuary",
  ],
  shadowland: [
    "Choked Estuary", "Foreboding Ruins", "Fortified Village", "Frostboil Snarl", "Furycalm Snarl",
    "Game Trail", "Necroblossom Snarl", "Port Town", "Shineshadow Snarl", "Vineglimmer Snarl",
  ],
  tangoland: [
    "Canopy Vista", "Cinder Glade", "Eclipsed Steppe", "Prairie Stream", "Radiant Summit",
    "Scorched Geyser", "Smoldering Marsh", "Sodden Verdure", "Sunken Hollow", "Vernal Fen",
  ],
  triome: [
    "Indatha Triome", "Jetmir's Garden", "Ketria Triome", "Raffine's Tower", "Raugrin Triome",
    "Savai Triome", "Spara's Headquarters", "Xander's Lounge", "Zagoth Triome", "Ziatora's Proving Ground",
  ],
  triland: [
    "Arcane Sanctum", "Crumbling Necropolis", "Frontier Bivouac", "Jungle Shrine", "Mystic Monastery",
    "Nomad Outpost", "Opulent Palace", "Sandsteppe Citadel", "Savage Lands", "Seaside Citadel",
  ],
  bikeland: [
    "Canyon Slough", "Coastal Peak", "Festering Thicket", "Fetid Pools", "Glittering Massif",
    "Irrigated Farmland", "Rain-Slicked Copse", "Scattered Groves", "Sheltered Thicket", "Umbral Expanse",
  ],
  storageland: [
    "Bottomless Vault", "Calciform Pools", "Crucible of the Spirit Dragon", "Dreadship Reef",
    "Dwarven Hold", "Fungal Reaches", "Hollow Trees", "Icatian Store",
    "Mage-Ring Network", "Molten Slagheap", "Saltcrusted Steppe", "Sand Silos",
  ],
  vergeland: [
    "Blazemire Verge", "Bleachbone Verge", "Floodfarm Verge", "Gloomlake Verge", "Hushwood Verge",
    "Riverpyre Verge", "Sunbillow Verge", "Thornspire Verge", "Wastewood Verge", "Willowrush Verge",
  ],
  creatureland: [
    "Blinkmoth Nexus", "Cactus Preserve", "Cave of the Frost Dragon", "Cavernous Maw", "Celestial Colonnade",
    "Crawling Barrens", "Creeping Tar Pit", "Den of the Bugbear", "Dread Statuary", "Faceless Haven",
    "Faerie Conclave", "Forbidding Watchtower", "Frostwalk Bastion", "Ghitu Encampment", "Great Hall of the Biblioplex",
    "Hall of Echoes", "Hall of Storm Giants", "Hissing Quagmire", "Hive of the Eye Tyrant", "Hostile Desert",
    "Inkmoth Nexus", "Lair of the Hydra", "Lavaclaw Reaches", "Lumbering Falls", "Mishra's Factory",
    "Mishra's Foundry", "Mobilized District", "Mutavault", "Nantuko Monastery", "Needle Spires",
    "Raging Ravine", "Restless Anchorage", "Restless Bivouac", "Restless Cottage", "Restless Fortress",
    "Restless Prairie", "Restless Reef", "Restless Ridgeline", "Restless Spire", "Restless Vents",
    "Restless Vinestalk", "Rising Chicane", "Shambling Vent", "Shore Leave Planet", "Soulstone Sanctuary",
    "Spawning Pool", "Stalking Stones", "Stirring Wildwood", "Svogthos, the Restless Tomb", "Treetop Village",
    "Wandering Fumarole",
  ],
};

function buildDefaultLandCycleSets(): Record<string, ReadonlySet<string>> {
  const result: Record<string, ReadonlySet<string>> = {};
  for (const [cycle, names] of Object.entries(SCRYFALL_IS_LAND_CYCLES)) {
    const set = new Set<string>();
    for (const name of names) {
      set.add(name.toLowerCase());
    }
    result[cycle] = set;
  }
  return result;
}

export const DEFAULT_LAND_CYCLE_SETS: Record<string, ReadonlySet<string>> =
  buildDefaultLandCycleSets();

export function buildLandCycleIndex(
  cycleSets: Record<string, ReadonlySet<string>>,
): ReadonlyMap<string, readonly string[]> {
  const byName = new Map<string, Set<string>>();
  const addMapping = (name: string, cycle: string) => {
    if (!name) return;
    let set = byName.get(name);
    if (!set) {
      set = new Set<string>();
      byName.set(name, set);
    }
    set.add(cycle);
  };

  for (const [cycle, names] of Object.entries(cycleSets)) {
    for (const rawName of names) {
      const lowerName = rawName.trim().toLowerCase();
      if (!lowerName) continue;
      addMapping(lowerName, cycle);
      if (lowerName.includes(" // ")) {
        addMapping(lowerName.split(" // ")[0].trim(), cycle);
      }
    }
  }

  const index = new Map<string, readonly string[]>();
  for (const [name, cycles] of byName) {
    index.set(name, Array.from(cycles).sort());
  }
  return index;
}

export const DEFAULT_LAND_CYCLE_INDEX: ReadonlyMap<string, readonly string[]> =
  buildLandCycleIndex(DEFAULT_LAND_CYCLE_SETS);

export interface ScryfallLandCycleRefreshConfig {
  apiOrigin: string;
  headers?: Record<string, string>;
  onRefreshed?: () => void;
  refreshIntervalMs?: number;
}

const DEFAULT_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

let activeLandCycleIndex: ReadonlyMap<string, readonly string[]> =
  DEFAULT_LAND_CYCLE_INDEX;
let refreshConfig: ScryfallLandCycleRefreshConfig | null = null;
let refreshConfigGeneration = 0;
let lastRefreshStartedAt = 0;
let refreshInFlight: Promise<void> | null = null;

export function configureScryfallLandCycleRefresh(
  config: ScryfallLandCycleRefreshConfig | null,
): void {
  refreshConfigGeneration++;
  refreshConfig = config;
  lastRefreshStartedAt = 0;
}

/**
 * Starts from the built-in 23 Scryfall land cycles and refreshes live from
 * Scryfall's `is:<cycle>` search endpoint so newly printed cycle members are
 * picked up automatically. Falls back cleanly to built-in names if offline or
 * rate-limited, or when `MAULT_SCRYFALL_IS_OFFLINE=1` is set.
 */
export async function loadScryfallIsLandCycles(
  apiOrigin: string,
  headers: Record<string, string>,
  addLog?: (msg: string) => void,
  signal?: AbortSignal,
): Promise<Record<string, ReadonlySet<string>>> {
  const cycleSets: Record<string, Set<string>> = {};
  for (const [cycle, baseSet] of Object.entries(DEFAULT_LAND_CYCLE_SETS)) {
    cycleSets[cycle] = new Set(baseSet);
  }

  if (process.env.MAULT_SCRYFALL_IS_OFFLINE === "1") {
    return cycleSets;
  }

  let refreshedCount = 0;
  for (const cycle of Object.keys(SCRYFALL_IS_LAND_CYCLES)) {
    if (signal?.aborted) break;
    try {
      let nextUrl: string | null =
        `${apiOrigin}/cards/search?q=${encodeURIComponent(`is:${cycle}`)}&unique=cards`;
      while (nextUrl && !signal?.aborted) {
        const timeout = AbortSignal.timeout(8000);
        const combinedSignal = signal
          ? AbortSignal.any([signal, timeout])
          : timeout;
        const res = await fetch(nextUrl, {
          headers: { Accept: "application/json", ...headers },
          signal: combinedSignal,
        });
        if (!res.ok) break;
        const page = (await res.json()) as {
          data?: { name?: string }[];
          has_more?: boolean;
          next_page?: string;
        };
        for (const item of page.data ?? []) {
          if (item.name) cycleSets[cycle].add(item.name.toLowerCase());
        }
        nextUrl = page.has_more && page.next_page ? page.next_page : null;
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 110);
          timer.unref?.();
        });
      }
      refreshedCount++;
    } catch {
      // Keep built-in cycle entries on transient errors or aborted requests.
    }
  }

  if (addLog) {
    addLog(
      `Loaded Scryfall is: land cycle tags (${refreshedCount}/${Object.keys(SCRYFALL_IS_LAND_CYCLES).length} refreshed live).`,
    );
  }
  return cycleSets;
}

function landCycleIndexEquals(
  a: ReadonlyMap<string, readonly string[]>,
  b: ReadonlyMap<string, readonly string[]>,
): boolean {
  if (a.size !== b.size) return false;
  for (const [name, tagsA] of a) {
    const tagsB = b.get(name);
    if (!tagsB || tagsA.length !== tagsB.length) return false;
    for (let i = 0; i < tagsA.length; i++) {
      if (tagsA[i] !== tagsB[i]) return false;
    }
  }
  return true;
}

function resolveRefreshIntervalMs(config: ScryfallLandCycleRefreshConfig): number {
  if (
    typeof config.refreshIntervalMs === "number" &&
    Number.isFinite(config.refreshIntervalMs) &&
    config.refreshIntervalMs > 0
  ) {
    return config.refreshIntervalMs;
  }
  const envHours = Number(process.env.MAULT_SCRYFALL_IS_REFRESH_HOURS);
  if (Number.isFinite(envHours) && envHours > 0) {
    return envHours * 60 * 60 * 1000;
  }
  return DEFAULT_REFRESH_INTERVAL_MS;
}

function maybeRefreshLandCyclesInBackground(): void {
  if (!refreshConfig) return;
  if (process.env.MAULT_SCRYFALL_IS_OFFLINE === "1") return;
  if (refreshInFlight !== null) return;

  const intervalMs = resolveRefreshIntervalMs(refreshConfig);
  if (lastRefreshStartedAt > 0 && Date.now() - lastRefreshStartedAt < intervalMs) {
    return;
  }

  const activeConfig = refreshConfig;
  const configGen = refreshConfigGeneration;
  lastRefreshStartedAt = Date.now();
  refreshInFlight = loadScryfallIsLandCycles(
    activeConfig.apiOrigin,
    activeConfig.headers ?? {},
  )
    .then((sets) => {
      if (configGen !== refreshConfigGeneration) return;
      const nextIndex = buildLandCycleIndex(sets);
      if (!landCycleIndexEquals(activeLandCycleIndex, nextIndex)) {
        activeLandCycleIndex = nextIndex;
        activeConfig.onRefreshed?.();
      }
    })
    .catch(() => {
      // Keep built-in or previously loaded land-cycle index on failure.
    })
    .finally(() => {
      refreshInFlight = null;
    });
}

type FaceLike = Record<string, unknown>;

/**
 * Computes Scryfall land-cycle `is:` tags (`fetchland`, `shockland`, `dual`, etc.)
 * in O(1) using canonical English `raw.name` or front-face name so non-English printings match too.
 */
export function computeScryfallLandCycles(
  raw: Record<string, unknown>,
  landCycleIndex: ReadonlyMap<string, readonly string[]> = activeLandCycleIndex,
): string[] {
  const faces = Array.isArray(raw.card_faces)
    ? (raw.card_faces as FaceLike[]).filter((f) => f && typeof f === "object")
    : [];

  const fullName = typeof raw.name === "string" ? raw.name.trim().toLowerCase() : "";
  const frontName =
    faces[0] && typeof faces[0].name === "string"
      ? faces[0].name.trim().toLowerCase()
      : fullName.includes(" // ")
        ? fullName.split(" // ")[0].trim()
        : "";

  const fullMatches = fullName ? landCycleIndex.get(fullName) : undefined;
  const frontMatches =
    frontName && frontName !== fullName ? landCycleIndex.get(frontName) : undefined;

  if (!fullMatches && !frontMatches) return [];
  if (fullMatches && !frontMatches) return [...fullMatches];
  if (!fullMatches && frontMatches) return [...frontMatches];
  return Array.from(new Set([...(fullMatches ?? []), ...(frontMatches ?? [])])).sort();
}

export function withScryfallIsTags<T extends object>(
  rawInput: unknown,
  target: T,
): T & { scryfall_land_cycle: string[] } {
  maybeRefreshLandCyclesInBackground();
  const rawObj =
    rawInput && typeof rawInput === "object"
      ? (rawInput as Record<string, unknown>)
      : (target as Record<string, unknown>);
  return {
    ...target,
    scryfall_land_cycle: computeScryfallLandCycles(rawObj),
  };
}

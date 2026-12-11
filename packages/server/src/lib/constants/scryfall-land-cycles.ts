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

export const SCRYFALL_LAND_CYCLE_DATA_KEY = "scryfall_land_cycle";
export const SCRYFALL_LAND_CYCLE_SEARCH_TIMEOUT_MS = 8000;
export const SCRYFALL_LAND_CYCLE_SEARCH_ATTEMPTS = 4;
export const SCRYFALL_SEARCH_REQUEST_SPACING_MS = 500;
export const SCRYFALL_RATE_LIMITED_DEFAULT_WAIT_MS = 30_000;
export const SCRYFALL_RATE_LIMITED_MAX_WAIT_MS = 120_000;
export const SCRYFALL_LAND_CYCLE_INDEX_MAX_AGE_MS = 6 * 60 * 60 * 1000;

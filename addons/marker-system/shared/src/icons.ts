/**
 * TweakDB mappin icons shipped with the game, read out of the core scripts.
 * `Texture(id, name)` accepts any `MappinIcons.*` record, including ones added
 * by other mods — this list is a convenience for discovery, not a whitelist.
 */
/**
 * Texture parts of the vanilla `mappin_icons.inkatlas`. These are what the world
 * map, the minimap and 3D all draw, so one part is one icon on every surface.
 */
export const MAPPIN_PARTS = [
  'apartment',
  'dynamic_event',
  'wait',
  'outpost',
  'Hit',
  'Allow',
  'BackOut',
  'asterix',
  'map_bounty',
  'Distract',
  'TakeControl',
  'Techie',
  'Solo',
  'Netrunner',
  'GetIn',
  'devil_horns',
  'Cool',
  'Reflex',
  'LifepathCorpo',
  'LifepathNomad',
  'LifepathStreetKid',
  'danger',
  'codex_character',
  'MapPin',
  'QuestSuccess',
  'QuestSuccessPopup',
  'QuestionMark',
  'FastTravel',
  'Dogtown',
] as const;

export type MappinPart = (typeof MAPPIN_PARTS)[number];

export const DEFAULT_MAPPIN_PART = 'apartment';

/**
 * TweakDB mappin icons shipped with the game, read out of the core scripts.
 * `Texture(id, name)` accepts any `MappinIcons.*` record, including ones added
 * by other mods — this list is a convenience for discovery, not a whitelist.
 */
export const MAPPIN_ICONS = [
  'MappinIcons.BackdoorDeviceMappin',
  'MappinIcons.BiohazardGrenadeMappin',
  'MappinIcons.ClueLaterMappin',
  'MappinIcons.ClueMappin',
  'MappinIcons.ControlPanleDeviceMappin',
  'MappinIcons.CuttingGrenadeMappin',
  'MappinIcons.DistractMappin',
  'MappinIcons.DropPointMappin',
  'MappinIcons.EMPGrenadeMappin',
  'MappinIcons.EnemyNetrunnerMappin',
  'MappinIcons.ExplosiveDevice',
  'MappinIcons.FastTravelMappin',
  'MappinIcons.FlashbangGrenadeMappin',
  'MappinIcons.GenericDeviceMappin',
  'MappinIcons.GrenadeMappin',
  'MappinIcons.HackableDeviceMappin',
  'MappinIcons.HideBodyMappin',
  'MappinIcons.IncendiaryGrenadeMappin',
  'MappinIcons.InteractiveDeviceMappin',
  'MappinIcons.LootAmmoGenericMappin',
  'MappinIcons.LootMappin',
  'MappinIcons.LootMappinIconic',
  'MappinIcons.NPCMappin',
  'MappinIcons.PhoneCallMappin',
  'MappinIcons.PlayerStashMappin',
  'MappinIcons.QuestMappin',
  'MappinIcons.ReconGrenadeMappin',
  'MappinIcons.ShardMappin',
  'MappinIcons.SmokeGrenadeMappin',
  'MappinIcons.WardrobeMappin',
] as const;

export type MappinIcon = (typeof MAPPIN_ICONS)[number];

export const DEFAULT_MAPPIN_ICON = 'MappinIcons.GenericDeviceMappin';

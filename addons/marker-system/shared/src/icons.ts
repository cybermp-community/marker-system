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

public class MarkersPatchesUtil extends IScriptable {
  public static func DataFor(mappin: ref<IMappin>) -> ref<MarkersMappinData> {
    if !IsDefined(mappin) {
      return null;
    };
    return mappin.GetScriptData() as MarkersMappinData;
  }
}

/** Tint and scale only: used where the engine draws the TweakDB icon itself. */
@addMethod(BaseMappinBaseController)
protected func ApplyMarkersTint(data: ref<MarkersMappinData>) -> Void {
  let icon = inkWidgetRef.Get(this.iconWidget);
  if !IsDefined(icon) {
    return;
  };
  data.Bind(this);
  icon.UnbindProperty(n"tintColor");
  icon.SetTintColor(new HDRColor(MarkersColor.Red(data.color), MarkersColor.Green(data.color), MarkersColor.Blue(data.color), 1.0));
  icon.SetScale(new Vector2(data.scale, data.scale));
}

@addMethod(BaseMappinBaseController)
protected func ApplyMarkersView(data: ref<MarkersMappinData>) -> Void {
  let system = MarkersSystem.Get();
  if !IsDefined(system) {
    return;
  };
  let icon = inkWidgetRef.Get(this.iconWidget);
  if !IsDefined(icon) {
    return;
  };
  data.Bind(this);
  // The caller's timer decides the values: `Paint` writes them and refresh
  // applies them to every bound controller, exactly like the old project.
  let red: Float = MarkersColor.Red(data.color);
  let green: Float = MarkersColor.Green(data.color);
  let blue: Float = MarkersColor.Blue(data.color);
  // Exactly what worked in the old project: atlas, texture part, tint, scale.
  inkImageRef.SetAtlasResource(this.iconWidget, r"base\\gameplay\\gui\\common\\icons\\mappin_icons.inkatlas");
  inkImageRef.SetTexturePart(this.iconWidget, data.icon);
  icon.UnbindProperty(n"tintColor");
  icon.SetTintColor(new HDRColor(red, green, blue, 1.0));
  icon.SetScale(new Vector2(data.scale, data.scale));
}

/** First bind, before any tick arrives. */
@wrapMethod(GameplayMappinController)
private func UpdateIcon() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersTint(data);
  };
}

@wrapMethod(BaseWorldMapMappinController)
protected func UpdateIcon() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersView(data);
  };
}

@wrapMethod(WorldMapMenuGameController)
protected cb func OnZoomLevelChanged(oldLevel: Int32, newLevel: Int32) -> Bool {
  let system = MarkersSystem.Get();
  if IsDefined(system) {
    system.SetZoomLevel(newLevel);
  };
  return wrappedMethod(oldLevel, newLevel);
}

@addMethod(BaseWorldMapMappinController)
protected func ApplyMarkersZoom(out opacity: Float, out interactive: Bool) -> Void {
  let system = MarkersSystem.Get();
  if !IsDefined(system) {
    return;
  };
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if !IsDefined(data) || !system.HasZoomRange(data) {
    return;
  };
  let visible: Bool = system.IsZoomVisible(data);
  this.isVisibleInFilterAndZoom = visible;
  opacity = visible ? 1.0 : 0.0;
  interactive = visible;
}

@wrapMethod(BaseWorldMapMappinController)
private final func GetDesiredOpacityAndInteractivity(out opacity: Float, out interactive: Bool) -> Void {
  wrappedMethod(opacity, interactive);
  this.ApplyMarkersZoom(opacity, interactive);
}

@wrapMethod(BaseWorldMapMappinController)
public final func SelectMappin() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    if IsDefined(this.m_selectAnim) {
      this.m_selectAnim.Stop();
      this.m_selectAnim = null;
    };
    this.ApplyMarkersView(data);
  };
}

@wrapMethod(BaseWorldMapMappinController)
public final func UnselectMappin() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    if IsDefined(this.m_selectAnim) {
      this.m_selectAnim.Stop();
      this.m_selectAnim = null;
    };
    this.ApplyMarkersView(data);
  };
}

/**
 * The mod's own minimap hook, ported as-is: it replaces `Update` instead of
 * wrapping it, because the vanilla body has to keep running for other mappins.
 * Our markers take the custom branch; everything else keeps the vanilla path.
 */
@replaceMethod(MinimapDeviceMappinController)
protected func Update() -> Void {
  let gameplayRoleData: ref<GameplayRoleMappinData>;
  let iconID: TweakDBID;
  let isIconIDValid: Bool;
  let shouldShowEffectArea: Bool;
  let shouldShowMappin: Bool;
  let texturePart: CName;
  super.Update();
  gameplayRoleData = this.GetVisualData();
  if IsDefined(gameplayRoleData) && gameplayRoleData.m_showOnMiniMap {
    let custom = gameplayRoleData as MarkersMappinData;
    if IsDefined(custom) {
      this.ApplyMarkersView(custom);
      this.SetEffectAreaRadius(0.00);
      this.SetForceHide(false);
      return;
    };
    iconID = gameplayRoleData.m_textureID;
    isIconIDValid = TDBID.IsValid(iconID);
    if isIconIDValid {
      this.SetTexture(this.iconWidget, iconID);
    } else {
      texturePart = this.GetTexturePartForDeviceEffect(gameplayRoleData.m_gameplayRole);
      inkImageRef.SetTexturePart(this.iconWidget, texturePart);
      isIconIDValid = NotEquals(texturePart, n"None");
    };
    shouldShowMappin = isIconIDValid;
  } else {
    shouldShowMappin = false;
  };
  shouldShowEffectArea = shouldShowMappin && (gameplayRoleData.m_isCurrentTarget || gameplayRoleData.m_isTagged);
  this.SetEffectAreaRadius(shouldShowEffectArea ? gameplayRoleData.m_range : 0.00);
  this.SetForceHide(!shouldShowMappin);
}

/** 3D world mappins tick through `OnUpdate`. */
@wrapMethod(GameplayMappinController)
protected cb func OnUpdate() -> Bool {
  let result: Bool = wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    // The mod's own line: the vanilla scanning diamond sits on top of the icon.
    inkWidgetRef.SetVisible(this.m_scanningDiamond, false);
    this.ApplyMarkersView(data);
  };
  return result;
}

/** Generic minimap mappins (the vanilla diamond) run through the base controller. */
@wrapMethod(BaseMinimapMappinController)
protected func Update() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersView(data);
  };
}

/**
 * Quest-flavoured mappins (our variant is a quest variant) are drawn by
 * `QuestMappinController`, which owns the scanning diamond.
 */
@wrapMethod(QuestMappinController)
protected cb func OnUpdate() -> Bool {
  let result: Bool = wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    // The mod hid the scanning diamond; the quest controller also draws a
    // selector diamond and a portal icon on top of the mappin icon.
    inkWidgetRef.SetVisible(this.m_scanningDiamond, false);
    inkWidgetRef.SetVisible(this.m_selector, false);
    this.ApplyMarkersTint(data);
  };
  return result;
}

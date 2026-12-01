public class MarkersPatchesUtil extends IScriptable {
  public static func DataFor(mappin: ref<IMappin>) -> ref<MarkersMappinData> {
    if !IsDefined(mappin) {
      return null;
    };
    return mappin.GetScriptData() as MarkersMappinData;
  }
}

/** Tint and scale only: used where the engine draws the TweakDB icon itself. */
/** Map and minimap draw an atlas texture part; 3D draws the TweakDB icon. */
@addMethod(BaseMappinBaseController)
protected func ApplyMarkersView(data: ref<MarkersMappinData>) -> Void {
  let icon = inkWidgetRef.Get(this.iconWidget);
  if !IsDefined(icon) {
    return;
  };
  data.Bind(this);
  let sampledColor: Uint32;
  let sampledScale: Float;
  let sampledRotation: Float;
  data.Sample(sampledColor, sampledScale, sampledRotation);
  inkImageRef.SetAtlasResource(this.iconWidget, r"base\\gameplay\\gui\\common\\icons\\mappin_icons.inkatlas");
  inkImageRef.SetTexturePart(this.iconWidget, data.icon);
  icon.UnbindProperty(n"tintColor");
  icon.SetTintColor(new HDRColor(MarkersColor.Red(sampledColor), MarkersColor.Green(sampledColor), MarkersColor.Blue(sampledColor), 1.0));
  icon.SetScale(new Vector2(sampledScale, sampledScale));
  icon.SetRenderTransformPivot(new Vector2(0.5, 0.5));
  icon.SetRotation(sampledRotation * 57.2957795);
}

/** Zoom state for the world map, re-applied from the tick. */
@addMethod(BaseWorldMapMappinController)
public func ApplyZoomFlags(data: ref<MarkersMappinData>) -> Void {
  let system = MarkerRegistry.Get();
  let visible: Bool = true;
  if IsDefined(system) && system.HasZoomRange(data) {
    visible = system.IsZoomVisible(data);
  };
  if Equals(data.lastZoomVisible, visible) {
    return;
  };
  data.lastZoomVisible = visible;
  this.inZoomLevel = visible;
  this.isVisibleInFilterAndZoom = visible;
  // The map's own hide/show animation is what actually moves the mappin; the
  // flags above only tell it what state it should land in.
  this.PlayHideShowAnim();
}

/** Hides the marker in 3D once the player is outside its range. */
@addMethod(QuestMappinController)
protected func ApplyDistanceVisibility(data: ref<MarkersMappinData>) -> Void {
  let game: GameInstance = GetGameInstance();
  let player: ref<GameObject> = GameInstance.GetPlayerSystem(game).GetLocalPlayerMainGameObject();
  if !IsDefined(player) {
    return;
  };
  inkWidgetRef.SetVisible(this.iconWidget, data.IsWithinDistance(player.GetWorldPosition()));
}

/** Tint and scale, applied from the sampled timeline values. */
@addMethod(BaseMappinBaseController)
protected func ApplyMarkersValues(color: Uint32, scale: Float, rotation: Float) -> Void {
  let icon = inkWidgetRef.Get(this.iconWidget);
  if !IsDefined(icon) {
    return;
  };
  icon.UnbindProperty(n"tintColor");
  icon.SetTintColor(new HDRColor(MarkersColor.Red(color), MarkersColor.Green(color), MarkersColor.Blue(color), 1.0));
  icon.SetScale(new Vector2(scale, scale));
  // A pivot at the centre keeps a rotated icon in place; without it the widget
  // swings around its top-left corner and leaves the frame.
  icon.SetRenderTransformPivot(new Vector2(0.5, 0.5));
  icon.SetRotation(rotation * 57.2957795);
}


/** First bind, before any tick arrives. */
/**
 * 3D icons: the vanilla body re-applies the TweakDB icon, so for our markers it
 * is skipped entirely — that is what the mod does, and the only way the atlas
 * part survives in 3D.
 */
@wrapMethod(GameplayMappinController)
private func UpdateIcon() -> Void {
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    inkWidgetRef.SetVisible(this.m_scanningDiamond, false);
    this.ApplyMarkersView(data);
    return;
  };
  wrappedMethod();
}

@wrapMethod(BaseWorldMapMappinController)
protected func UpdateIcon() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersView(data);
  };
}

/**
 * The map fades unselected mappins; ours stay at full opacity so a fresh marker
 * reads the same whether or not the player hovers it.
 */
@wrapMethod(BaseWorldMapMappinController)
private final func GetDesiredOpacityAndInteractivity(out opacity: Float, out interactive: Bool) -> Void {
  wrappedMethod(opacity, interactive);
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if !IsDefined(data) {
    return;
  };
  let system = MarkerRegistry.Get();
  if IsDefined(system) && system.HasZoomRange(data) && !system.IsZoomVisible(data) {
    opacity = 0.0;
    interactive = false;
    this.isVisibleInFilterAndZoom = false;
    return;
  };
  // Inside its range a marker reads at full strength: the map dims unselected
  // mappins, which makes a field of ours look half broken.
  opacity = 1.0;
}

@wrapMethod(WorldMapMenuGameController)
protected cb func OnZoomLevelChanged(oldLevel: Int32, newLevel: Int32) -> Bool {
  let system = MarkerRegistry.Get();
  if IsDefined(system) {
    system.SetZoomLevels(newLevel, this.GetTotalZoomLevels(), this.GetCurrentZoom());
  };
  return wrappedMethod(oldLevel, newLevel);
}

@addMethod(BaseWorldMapMappinController)
protected func ApplyMarkersZoom(out opacity: Float, out interactive: Bool) -> Void {
  let system = MarkerRegistry.Get();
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
public final func SelectMappin() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    if IsDefined(this.m_selectAnim) {
      this.m_selectAnim.Stop();
      this.m_selectAnim = null;
    };
    data.Refresh();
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
    data.Refresh();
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
    data.Refresh();
  };
  return result;
}

/** Generic minimap mappins run through the base controller. */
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
    data.Refresh();
  };
  return result;
}

/** Closing the map drops the zoom level, the way the old project did. */
@wrapMethod(WorldMapMenuGameController)
protected cb func OnEntityDetached() -> Bool {
  let system = MarkerRegistry.Get();
  if IsDefined(system) {
    system.ResetZoom();
  };
  return wrappedMethod();
}

/**
 * Tooltip text for our markers. The vanilla path falls back to "Unknown" when
 * the mappin has no caption, so an empty declaration hides the whole tooltip;
 * a title alone hides the description line, and both are printed when both
 * are declared.
 */
@wrapMethod(WorldMapTooltipController)
public func SetData(const data: script_ref<WorldMapTooltipData>, menu: ref<WorldMapMenuGameController>) -> Void {
  wrappedMethod(data, menu);
  let info: WorldMapTooltipData = Deref(data);
  if !IsDefined(info.mappin) {
    return;
  };
  let ourData = info.mappin.GetScriptData() as MarkersMappinData;
  if !IsDefined(ourData) {
    return;
  };
  let hasTitle: Bool = StrLen(ourData.title) > 0;
  let hasDesc: Bool = StrLen(ourData.description) > 0;
  if !hasTitle && !hasDesc {
    inkWidgetRef.SetVisible(this.m_root, false);
    inkWidgetRef.SetVisible(this.m_titleText, false);
    inkWidgetRef.SetVisible(this.m_descText, false);
    inkWidgetRef.SetVisible(this.m_lineBreak, false);
    inkWidgetRef.SetVisible(this.m_bar, false);
    inkWidgetRef.SetVisible(this.m_icon, false);
    return;
  };
  inkWidgetRef.SetVisible(this.m_root, true);
  inkWidgetRef.SetVisible(this.m_bar, true);
  inkWidgetRef.SetVisible(this.m_icon, true);
  inkTextRef.SetText(this.m_titleText, ourData.title);
  inkTextRef.SetText(this.m_descText, ourData.description);
  inkWidgetRef.SetVisible(this.m_titleText, hasTitle);
  inkWidgetRef.SetVisible(this.m_descText, hasDesc);
  inkWidgetRef.SetVisible(this.m_lineBreak, hasTitle && hasDesc);
}

public class MarkersPatchesUtil extends IScriptable {
  /** Player world position; false while there is no local player yet. */
  public static func PlayerPosition(out position: Vector4) -> Bool {
    let player: ref<GameObject> = GameInstance.GetPlayerSystem(GetGameInstance()).GetLocalPlayerMainGameObject();
    if !IsDefined(player) {
      return false;
    };
    position = player.GetWorldPosition();
    return true;
  }

  public static func DataFor(mappin: ref<IMappin>) -> ref<MarkersMappinData> {
    if !IsDefined(mappin) {
      return null;
    };
    return mappin.GetScriptData() as MarkersMappinData;
  }
}

@addField(BaseMappinBaseController)
private let markersHiddenRoot: wref<inkWidget>;

/** Atlas part the controller currently shows, so a refresh skips an unchanged icon. */
@addField(BaseMappinBaseController)
private let markersAppliedIcon: String;

/** Restore only visibility that the surface gate changed, before vanilla updates a pooled view. */
@addMethod(BaseMappinBaseController)
protected func RestoreMarkerSurface() -> Void {
  // A pooled view can be handed to another mappin, so the cached part is stale.
  this.markersAppliedIcon = "";
  if IsDefined(this.markersHiddenRoot) {
    this.markersHiddenRoot.SetVisible(true);
    this.markersHiddenRoot = null;
  };
}

/**
 * Sets the atlas part of a custom marker. Vanilla icon updates, view creation
 * and every `MarkersMappinData.Refresh` end up here, so the cached part keeps
 * the tick cheap for animated markers.
 */
@addMethod(BaseMappinBaseController)
protected func ApplyMarkersIcon(data: ref<MarkersMappinData>) -> Void {
  let part: String = NameToString(data.icon);
  if Equals(part, this.markersAppliedIcon) {
    return;
  };
  if !IsDefined(inkWidgetRef.Get(this.iconWidget)) {
    return;
  };
  inkImageRef.SetAtlasResource(this.iconWidget, r"base\\gameplay\\gui\\common\\icons\\mappin_icons.inkatlas");
  inkImageRef.SetTexturePart(this.iconWidget, data.icon);
  this.markersAppliedIcon = part;
}

@addMethod(BaseMappinBaseController)
public func ApplyMarkerSurface(data: ref<MarkersMappinData>) -> Bool {
  let allowed: Bool = true;
  if IsDefined(this as QuestMappinController) {
    allowed = data.ShowsOn(1);
  } else {
    if IsDefined(this as BaseWorldMapMappinController) {
      allowed = data.ShowsOn(2);
    } else {
      if IsDefined(this as BaseMinimapMappinController) {
        allowed = data.ShowsOn(4);
      };
    };
  };
  if allowed {
    return true;
  };
  let root = this.GetRootWidget();
  if IsDefined(root) && root.IsVisible() {
    this.markersHiddenRoot = root;
    root.SetVisible(false);
  };
  return false;
}

@addMethod(BaseMappinBaseController)
protected func ApplyMarkersView(data: ref<MarkersMappinData>) -> Void {
  data.Bind(this);
  if !this.ApplyMarkerSurface(data) {
    return;
  };
  let icon = inkWidgetRef.Get(this.iconWidget);
  if !IsDefined(icon) {
    return;
  };
  let sampledColor: Uint32;
  let sampledScale: Float;
  let sampledRotation: Float;
  data.Sample(sampledColor, sampledScale, sampledRotation);
  this.ApplyMarkersIcon(data);
  icon.UnbindProperty(n"tintColor");
  icon.SetTintColor(new HDRColor(MarkersColor.Red(sampledColor), MarkersColor.Green(sampledColor), MarkersColor.Blue(sampledColor), 1.0));
  icon.SetScale(new Vector2(sampledScale, sampledScale));
  icon.SetRenderTransformPivot(new Vector2(0.5, 0.5));
  icon.SetRotation(sampledRotation * 57.2957795);
}

/** Zoom and distance state for the world map, re-applied from the tick. */
@addMethod(BaseWorldMapMappinController)
public func ApplyZoomFlags(data: ref<MarkersMappinData>) -> Void {
  let system = MarkerRegistry.Get();
  let visible: Bool = true;
  if IsDefined(system) && system.HasZoomRange(data) {
    visible = system.IsZoomVisible(data);
  };
  if visible {
    visible = this.WithinMapDistance(data);
  };
  if Equals(data.lastZoomVisible, visible) {
    return;
  };
  data.lastZoomVisible = visible;
  this.inZoomLevel = visible;
  this.isVisibleInFilterAndZoom = visible;
  // Changing the flags alone does not hide or show the marker.
  this.PlayHideShowAnim();
}

/** 3D range of the marker: `distance <= 0` means no limit. */
@addMethod(BaseMappinBaseController)
protected func WithinWorldDistance(data: ref<MarkersMappinData>) -> Bool {
  if data.distance <= 0.0 {
    return true;
  };
  let position: Vector4;
  if !MarkersPatchesUtil.PlayerPosition(position) {
    return true;
  };
  return data.IsWithinDistance(position);
}

/** World map and minimap range of the marker: `mapDistance <= 0` means no limit. */
@addMethod(BaseMappinBaseController)
protected func WithinMapDistance(data: ref<MarkersMappinData>) -> Bool {
  if data.mapDistance <= 0.0 {
    return true;
  };
  let position: Vector4;
  if !MarkersPatchesUtil.PlayerPosition(position) {
    return true;
  };
  return data.IsWithinMapDistance(position);
}

/** Hides the marker in 3D once the player is outside its range. */
@addMethod(QuestMappinController)
protected func ApplyDistanceVisibility(data: ref<MarkersMappinData>) -> Void {
  inkWidgetRef.SetVisible(this.iconWidget, this.WithinWorldDistance(data));
}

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


/** Skip the vanilla icon update for custom markers to keep their atlas part in 3D. */
@wrapMethod(GameplayMappinController)
private func UpdateIcon() -> Void {
  this.RestoreMarkerSurface();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    inkWidgetRef.SetVisible(this.m_scanningDiamond, false);
    this.ApplyMarkersView(data);
    return;
  };
  wrappedMethod();
}

@wrapMethod(QuestMappinController)
protected func UpdateIcon() -> Void {
  this.RestoreMarkerSurface();
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersView(data);
  };
}

@wrapMethod(BaseWorldMapMappinController)
protected func UpdateIcon() -> Void {
  this.RestoreMarkerSurface();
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
  if !data.ShowsOn(2) {
    opacity = 0.0;
    interactive = false;
    return;
  };
  let system = MarkerRegistry.Get();
  if IsDefined(system) && system.HasZoomRange(data) && !system.IsZoomVisible(data) {
    opacity = 0.0;
    interactive = false;
    this.isVisibleInFilterAndZoom = false;
    return;
  };
  if !this.WithinMapDistance(data) {
    opacity = 0.0;
    interactive = false;
    this.isVisibleInFilterAndZoom = false;
    return;
  };
  if opacity > 0.0 {
    opacity = 1.0;
  };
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
public final func CanSelectMappin() -> Bool {
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) && !data.ShowsOn(2) {
    return false;
  };
  return wrappedMethod();
}

@wrapMethod(BaseWorldMapMappinController)
public final func SelectMappin() -> Void {
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) && !data.ShowsOn(2) {
    return;
  };
  wrappedMethod();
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
 * Custom markers use the atlas path instead of the device icon and effect area.
 * The replacement retains the device marker logic for other mappins.
 */
@replaceMethod(MinimapDeviceMappinController)
protected func Update() -> Void {
  let gameplayRoleData: ref<GameplayRoleMappinData>;
  let iconID: TweakDBID;
  let isIconIDValid: Bool;
  let shouldShowEffectArea: Bool;
  let shouldShowMappin: Bool;
  let texturePart: CName;
  this.RestoreMarkerSurface();
  super.Update();
  gameplayRoleData = this.GetVisualData();
  if IsDefined(gameplayRoleData) && gameplayRoleData.m_showOnMiniMap {
    let custom = gameplayRoleData as MarkersMappinData;
    if IsDefined(custom) {
      this.ApplyMarkersView(custom);
      this.SetEffectAreaRadius(0.00);
      this.SetForceHide(!this.WithinMapDistance(custom));
      this.ApplyMarkerSurface(custom);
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
  this.RestoreMarkerSurface();
  let result: Bool = wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    inkWidgetRef.SetVisible(this.m_scanningDiamond, false);
    this.ApplyMarkerSurface(data);
    data.Refresh();
  };
  return result;
}

/** Generic minimap mappins run through the base controller. */
@wrapMethod(BaseMinimapMappinController)
protected func Update() -> Void {
  this.RestoreMarkerSurface();
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersView(data);
    this.SetForceHide(!this.WithinMapDistance(data));
  };
}

/**
 * Quest-flavoured mappins (our variant is a quest variant) are drawn by
 * `QuestMappinController`, which owns the scanning diamond.
 */
@wrapMethod(QuestMappinController)
protected cb func OnUpdate() -> Bool {
  this.RestoreMarkerSurface();
  let result: Bool = wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    // Both quest overlays sit on top of the custom icon.
    inkWidgetRef.SetVisible(this.m_scanningDiamond, false);
    inkWidgetRef.SetVisible(this.m_selector, false);
    this.ApplyMarkerSurface(data);
    data.Refresh();
  };
  return result;
}

@wrapMethod(WorldMapMenuGameController)
protected cb func OnEntityDetached() -> Bool {
  let system = MarkerRegistry.Get();
  if IsDefined(system) {
    system.ResetZoom();
  };
  return wrappedMethod();
}

/**
 * The vanilla tooltip uses "Unknown" for untitled markers. Hide it when both
 * custom text fields are empty.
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
  if !ourData.ShowsOn(2) || (!hasTitle && !hasDesc) {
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

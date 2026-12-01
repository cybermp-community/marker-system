public class MarkersPatchesUtil extends IScriptable {
  public static func DataFor(mappin: ref<IMappin>) -> ref<MarkersMappinData> {
    if !IsDefined(mappin) {
      return null;
    };
    return mappin.GetScriptData() as MarkersMappinData;
  }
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
    this.ApplyMarkersView(data);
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

/** Minimap icons are re-applied every frame: this is the mod's own hook. */
@wrapMethod(MinimapDeviceMappinController)
protected func Update() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersView(data);
  };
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

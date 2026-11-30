module Markers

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
  let value: MarkersValue = system.ValueAt(data);
  inkImageRef.SetAtlasResource(this.iconWidget, r"base\\gameplay\\gui\\common\\icons\\mappin_icons.inkatlas");
  inkImageRef.SetTexturePart(this.iconWidget, data.icon);
  icon.UnbindProperty(n"tintColor");
  icon.SetTintColor(new HDRColor(value.r, value.g, value.b, 1.0));
  icon.SetScale(new Vector2(value.scale, value.scale));
  icon.SetRotation(value.rotation * 57.2957795);
}

@wrapMethod(BaseWorldMapMappinController)
protected func UpdateIcon() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersView(data);
  };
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

@wrapMethod(GameplayMappinController)
private func UpdateIcon() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersView(data);
  };
}

@wrapMethod(MinimapDeviceMappinController)
protected func Update() -> Void {
  wrappedMethod();
  let data = MarkersPatchesUtil.DataFor(this.GetMappin());
  if IsDefined(data) {
    this.ApplyMarkersView(data);
  };
}

module Markers

/**
 * The addon's public contract. Any resource with `use_game_natives = true`
 * calls these methods through `mp.game.MarkersBridge`; argument order is
 * pinned by `tests/bridge-contract.test.ts`.
 */
public class MarkersBridge extends IScriptable {
  public static func Probe() -> String {
    return "markers v1 loaded";
  }

  public static func GetVersion() -> Int32 {
    return 1;
  }

  public static func Upsert(id: String, title: String, description: String, icon: String, x: Float, y: Float, z: Float, color: Uint32, scale: Float, rotation: Float, distance: Float, zoomMin: Int32, zoomMax: Int32, surfaceMask: Int32, keyCount: Int32, durationMs: Float, loop: Bool) -> Bool {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.UpsertMarker(id, title, description, icon, new Vector4(x, y, z, 1.0), color, scale, rotation, distance, zoomMin, zoomMax, surfaceMask, durationMs, loop);
  }

  public static func SetKey(id: String, index: Int32, at: Float, color: Uint32, scale: Float, rotation: Float, easing: Int32) -> Void {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return;
    };
    system.SetKey(id, index, at, color, scale, rotation, easing);
  }

  public static func Remove(id: String) -> Void {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return;
    };
    system.RemoveMarker(id);
  }

  public static func SetVisible(id: String, visible: Bool) -> Void {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return;
    };
    system.SetVisible(id, visible);
  }

  public static func Clear() -> Void {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return;
    };
    system.Clear();
  }
}

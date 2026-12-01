/**
 * The addon's public contract. Any resource with `use_game_natives = true`
 * calls these methods through `mp.game.MarkersBridge`; argument order is
 * pinned by `tests/bridge-contract.test.ts`.
 *
 * Every method carries at most eight arguments: the JS bridge crashes the
 * client on long argument lists, so a marker is described in four short calls —
 * Begin, Style, Flags, Commit — instead of one wide Upsert.
 */
public class MarkersBridge extends IScriptable {
  public static func Probe() -> String {
    return "markers v3 loaded";
  }

  public static func GetVersion() -> Int32 {
    return 3;
  }

  public static func Begin(id: String, title: String, description: String, icon: String, x: Float, y: Float, z: Float, color: Uint32) -> Bool {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.BeginMarker(id, title, description, icon, new Vector4(x, y, z, 1.0), color);
  }

  public static func Style(id: String, scale: Float, rotation: Float, distance: Float, zoomMin: Int32, zoomMax: Int32, surfaceMask: Int32, durationMs: Float) -> Bool {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.StyleMarker(id, scale, rotation, distance, zoomMin, zoomMax, surfaceMask, durationMs);
  }

  public static func Flags(id: String, loop: Bool, keyCount: Int32, throughWalls: Bool) -> Bool {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.SetMarkerFlags(id, loop, keyCount, throughWalls);
  }

  public static func Commit(id: String) -> Bool {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.CommitMarker(id);
  }

  public static func SetKey(id: String, index: Int32, at: Float, color: Uint32, scale: Float, rotation: Float, easing: Int32) -> Void {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return;
    };
    system.SetKey(id, index, at, color, scale, rotation, easing);
  }

  /** One-off change outside the timeline; the timeline itself runs in REDscript. */
  public static func Paint(id: String, color: Uint32, scale: Float, rotation: Float) -> Bool {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.PaintMarker(id, color, scale, rotation);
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

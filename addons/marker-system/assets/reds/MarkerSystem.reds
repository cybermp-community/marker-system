/**
 * The addon's public contract. Any resource with `use_game_natives = true`
 * calls these methods through `mp.game.MarkerSystem`; argument order is
 * pinned by `tests/bridge-contract.test.ts`.
 *
 * Every method carries at most eight arguments: the JS bridge crashes the
 * client on long argument lists, so a marker is described in four short calls —
 * Begin, Style, Flags, Commit — instead of one wide Upsert.
 */
public class MarkerSystem extends IScriptable {
  public static func Probe() -> String {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return "markers v5 loaded (no system)";
    };
    return "markers v5 loaded; " + system.Describe();
  }

  public static func GetVersion() -> Int32 {
    return 5;
  }

  public static func Begin(id: String, title: String, description: String, icon: String, x: Float, y: Float, z: Float, color: String) -> Bool {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.BeginMarker(id, title, description, icon, new Vector4(x, y, z, 1.0), color);
  }

  public static func Style(id: String, scale: Float, rotation: Float, distance: Float, zoomMin: Float, zoomMax: Float, surfaceMask: Int32, durationMs: Float) -> Bool {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.StyleMarker(id, scale, rotation, distance, zoomMin, zoomMax, surfaceMask, durationMs);
  }

  public static func Flags(id: String, loop: Bool, throughWalls: Bool) -> Bool {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.SetMarkerFlags(id, loop, throughWalls);
  }

  public static func Texture(id: String, name: String) -> Bool {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.SetTextureId(id, name);
  }

  public static func Key(id: String, at: Float, color: String, scale: Float, rotation: Float, easing: Int32) -> Bool {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.AddKey(id, at, color, scale, rotation, easing);
  }

  public static func Commit(id: String) -> Bool {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.CommitMarker(id);
  }

  /** One-off change outside the timeline; the timeline itself runs in REDscript. */
  public static func Paint(id: String, color: Uint32, scale: Float, rotation: Float) -> Bool {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.PaintMarker(id, color, scale, rotation);
  }

  public static func Remove(id: String) -> Void {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return;
    };
    system.RemoveMarker(id);
  }

  public static func SetVisible(id: String, visible: Bool) -> Void {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return;
    };
    system.SetVisible(id, visible);
  }

  public static func Clear() -> Void {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return;
    };
    system.Clear();
  }
}

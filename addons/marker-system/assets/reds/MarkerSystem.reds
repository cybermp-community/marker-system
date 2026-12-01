/**
 * Client resources call this class through `mp.game.MarkerSystem`.
 * Keep each method within the bridge's tested limit of eight arguments.
 */
public class MarkerSystem extends IScriptable {
  public static func Probe() -> String {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return "markers v8 loaded (no system)";
    };
    return "markers v8 loaded; " + system.Describe();
  }

  public static func GetVersion() -> Int32 {
    return 8;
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

  /**
   * Sets the visibility radius in metres for the 3D world and for the map
   * (world map and minimap); `0` means no limit on that surface.
   */
  public static func Distance(id: String, world: Float, map: Float) -> Bool {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.SetMarkerDistance(id, world, map);
  }

  /**
   * Sets the inner visibility radius in metres for the 3D world and for the map
   * (world map and minimap); `0` means no minimum on that surface.
   */
  public static func Near(id: String, world: Float, map: Float) -> Bool {
    let system = MarkerRegistry.Get();
    if !IsDefined(system) {
      return false;
    };
    return system.SetMarkerNear(id, world, map);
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

  /** Changes the base style. A timeline with keyframes and a positive duration takes precedence. */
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

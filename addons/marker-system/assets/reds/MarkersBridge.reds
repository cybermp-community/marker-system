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


  /** Debug ladder for the in-game bisect: each step returns a short status. */
  public static func DebugStep(step: Int32) -> String {
    let system = MarkersSystem.Get();
    if step == 0 {
      if IsDefined(system) {
        return "0-system-ok";
      };
      return "0-system-missing";
    };
    if !IsDefined(system) {
      return "system-missing";
    };
    if step == 1 {
      if system.EnsureMappinSystem() {
        return "1-mappin-system-ok";
      };
      return "1-mappin-system-missing";
    };
    if step == 2 {
      if system.DebugCreate() {
        return "2-data-ok";
      };
      return "2-data-failed";
    };
    if step == 3 {
      if system.DebugRegister() {
        return "3-register-ok";
      };
      return "3-register-failed";
    };
    if step >= 4 && step <= 8 {
      if system.DebugRegisterVariant(step) {
        return ToString(step) + "-variant-ok";
      };
      return ToString(step) + "-variant-failed";
    };
    if step == 9 {
      if system.DebugFullUpsert() {
        return "9-full-upsert-ok";
      };
      return "9-full-upsert-failed";
    };
    return "unknown-step";
  }


  /** Bridge marshalling probes: which argument shapes survive the JS call. */
  public static func JsProbeBool(value: Bool) -> Bool {
    return value;
  }

  public static func JsProbeFloat(value: Float) -> Float {
    return value;
  }

  public static func JsProbeMany(a: Float, b: Float, c: Float, d: Float, e: Float, f: Float, g: Float, h: Float, i: Float, j: Float, k: Float, l: Float, m: Float, n: Float, o: Float, p: Float, q: Float) -> Float {
    return a + q;
  }

  public static func Clear() -> Void {
    let system = MarkersSystem.Get();
    if !IsDefined(system) {
      return;
    };
    system.Clear();
  }
}

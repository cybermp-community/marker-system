/** One keyframe of a marker animation: phase 0..1 and the values reached there. */
public class MarkersKey {
  public let at: Float;
  public let color: Uint32;
  public let scale: Float;
  public let rotation: Float;
  public let easing: Int32;
}

public class MarkersMappinData extends GameplayRoleMappinData {
  public let id: String;
  public let title: String;
  public let description: String;
  public let icon: CName;
  public let textureId: TweakDBID;
  public let color: Uint32;
  public let scale: Float;
  public let rotation: Float;
  public let distance: Float;
  public let mapDistance: Float;
  public let minDistance: Float;
  public let minMapDistance: Float;
  public let zoomMin: Float;
  public let zoomMax: Float;
  public let surfaceMask: Int32;
  public let visible: Bool;
  public let position: Vector4;
  public let lastZoomVisible: Bool;
  public let durationMs: Float;
  public let keys: array<ref<MarkersKey>>;
  public let loop: Bool;
  public let startedAt: Float;
  private let views: array<wref<BaseMappinBaseController>>;

  /** The surface flags are 1 (3D), 2 (map), and 4 (minimap). */
  public func ShowsOn(surface: Int32) -> Bool {
    return (this.surfaceMask / surface) % 2 == 1;
  }

  public func Bind(view: ref<BaseMappinBaseController>) -> Void {
    let index: Int32 = 0;
    while index < ArraySize(this.views) {
      if this.views[index] == view {
        return;
      };
      index = index + 1;
    };
    ArrayPush(this.views, view);
  }

  /**
   * True when the marker is inside its own 3D range: at most `distance` metres
   * away (`<= 0` = no limit) and at least `minDistance` metres away (`<= 0` = no
   * minimum). The inner bound keeps a marker out of the way once the player
   * stands inside the area it marks.
   */
  public func IsWithinDistance(player: Vector4) -> Bool {
    if this.distance <= 0.0 && this.minDistance <= 0.0 {
      return true;
    };
    let range: Float = Vector4.Distance(this.position, player);
    if this.distance > 0.0 && range > this.distance {
      return false;
    };
    return this.minDistance <= 0.0 || range >= this.minDistance;
  }

  /** Same bounds as `IsWithinDistance`, for the world map and the minimap. */
  public func IsWithinMapDistance(player: Vector4) -> Bool {
    if this.mapDistance <= 0.0 && this.minMapDistance <= 0.0 {
      return true;
    };
    let range: Float = Vector4.Distance(this.position, player);
    if this.mapDistance > 0.0 && range > this.mapDistance {
      return false;
    };
    return this.minMapDistance <= 0.0 || range >= this.minMapDistance;
  }

  /** Uses the base style when there are no keys or no positive duration. */
  public func Sample(out color: Uint32, out scale: Float, out rotation: Float) -> Void {
    color = this.color;
    scale = this.scale;
    rotation = this.rotation;
    if this.durationMs <= 0.0 || ArraySize(this.keys) == 0 {
      return;
    };
    let elapsed: Float = MarkerRegistry.NowSeconds() - this.startedAt;
    let t: Float = elapsed * 1000.0 / this.durationMs;
    if this.loop {
      t = t - Cast<Float>(Cast<Int32>(t));
    } else {
      if t < 0.0 { t = 0.0; };
      if t > 1.0 { t = 1.0; };
    };
    let from: ref<MarkersKey> = this.keys[0];
    let to: ref<MarkersKey> = this.keys[ArraySize(this.keys) - 1];
    if t < from.at {
      t = from.at;
    };
    if t > to.at {
      t = to.at;
    };
    let index: Int32 = 0;
    while index < ArraySize(this.keys) - 1 {
      if t >= this.keys[index].at && t <= this.keys[index + 1].at {
        from = this.keys[index];
        to = this.keys[index + 1];
        index = ArraySize(this.keys);
      };
      index = index + 1;
    };
    this.MarkersKeyValues(from, to, t, color, scale, rotation);
  }

  private func MarkersKeyValues(from: ref<MarkersKey>, to: ref<MarkersKey>, t: Float, out color: Uint32, out scale: Float, out rotation: Float) -> Void {
    let span: Float = to.at - from.at;
    let local: Float = 0.0;
    if span > 0.0 {
      local = (t - from.at) / span;
    };
    let eased: Float = MarkerRegistry.Ease(from.easing, local);
    color = MarkersColor.Lerp(from.color, to.color, eased);
    scale = from.scale + (to.scale - from.scale) * eased;
    rotation = from.rotation + (to.rotation - from.rotation) * eased;
  }

  /** Re-applies the marker's look to every controller currently showing it. */
  public func Refresh() -> Void {
    let index: Int32 = ArraySize(this.views) - 1;
    let view: ref<BaseMappinBaseController>;
    let mappin: wref<IMappin>;
    while index >= 0 {
      view = this.views[index];
      if !IsDefined(view) {
        ArrayErase(this.views, index);
      } else {
        mappin = view.GetMappin();
        if !IsDefined(mappin) || (mappin.GetScriptData() as MarkersMappinData) != this {
          ArrayErase(this.views, index);
        } else {
          let color: Uint32;
          let scale: Float;
          let rotation: Float;
          this.Sample(color, scale, rotation);
          if view.ApplyMarkerSurface(this) {
            view.ApplyMarkersIcon(this);
            view.ApplyMarkersValues(color, scale, rotation);
          };
          let mapView: ref<BaseWorldMapMappinController> = view as BaseWorldMapMappinController;
          if IsDefined(mapView) && this.ShowsOn(2) {
            mapView.ApplyZoomFlags(this);
          };
          let worldView: ref<QuestMappinController> = view as QuestMappinController;
          if IsDefined(worldView) && this.ShowsOn(1) {
            worldView.ApplyDistanceVisibility(this);
          };
        };
      };
      index = index - 1;
    };
  }
}

public class MarkersRecord {
  public let id: String;
  public let mappin: NewMappinID;
  public let data: ref<MarkersMappinData>;
  public let position: Vector4;
  public let lastZoomVisible: Bool;
  public let active: Bool;
  public let registered: Bool;
  public let surfaceMask: Int32;
}

public abstract class MarkersColor {
  private static func Nibble(hex: String, index: Int32) -> Int32 {
    return StrFindFirst("0123456789abcdef", StrMid(hex, index, 1));
  }

  /** Packs RGB or RGBA hex as ARGB. Invalid input returns opaque white. */
  public static func Parse(text: String) -> Uint32 {
    let hex: String = text;
    if StrBeginsWith(hex, "#") {
      hex = StrAfterFirst(hex, "#");
    };
    hex = StrLower(hex);
    let size: Int32 = StrLen(hex);
    let red: Int32 = 255;
    let green: Int32 = 255;
    let blue: Int32 = 255;
    let alpha: Int32 = 255;
    if size == 3 {
      red = MarkersColor.Nibble(hex, 0) * 17;
      green = MarkersColor.Nibble(hex, 1) * 17;
      blue = MarkersColor.Nibble(hex, 2) * 17;
      if red < 0 || green < 0 || blue < 0 {
        return 4294967295u;
      };
    } else {
      if size == 6 || size == 8 {
        if MarkersColor.Nibble(hex, 0) < 0 || MarkersColor.Nibble(hex, 1) < 0 || MarkersColor.Nibble(hex, 2) < 0 || MarkersColor.Nibble(hex, 3) < 0 || MarkersColor.Nibble(hex, 4) < 0 || MarkersColor.Nibble(hex, 5) < 0 {
          return 4294967295u;
        };
        red = MarkersColor.Nibble(hex, 0) * 16 + MarkersColor.Nibble(hex, 1);
        green = MarkersColor.Nibble(hex, 2) * 16 + MarkersColor.Nibble(hex, 3);
        blue = MarkersColor.Nibble(hex, 4) * 16 + MarkersColor.Nibble(hex, 5);
        if size == 8 {
          if MarkersColor.Nibble(hex, 6) < 0 || MarkersColor.Nibble(hex, 7) < 0 {
            return 4294967295u;
          };
          alpha = MarkersColor.Nibble(hex, 6) * 16 + MarkersColor.Nibble(hex, 7);
        };
      } else {
        return 4294967295u;
      };
    };
    return Cast<Uint32>(alpha) * 16777216u + Cast<Uint32>(red) * 65536u + Cast<Uint32>(green) * 256u + Cast<Uint32>(blue);
  }

  public static func Lerp(from: Uint32, to: Uint32, t: Float) -> Uint32 {
    let red: Float = MarkersColor.Red(from) + (MarkersColor.Red(to) - MarkersColor.Red(from)) * t;
    let green: Float = MarkersColor.Green(from) + (MarkersColor.Green(to) - MarkersColor.Green(from)) * t;
    let blue: Float = MarkersColor.Blue(from) + (MarkersColor.Blue(to) - MarkersColor.Blue(from)) * t;
    return 4278190080u + Cast<Uint32>(red * 255.0) * 65536u + Cast<Uint32>(green * 255.0) * 256u + Cast<Uint32>(blue * 255.0);
  }

  public static func Red(color: Uint32) -> Float {
    return Cast<Float>((color / 65536u) % 256u) / 255.0;
  }

  public static func Green(color: Uint32) -> Float {
    return Cast<Float>((color / 256u) % 256u) / 255.0;
  }

  public static func Blue(color: Uint32) -> Float {
    return Cast<Float>(color % 256u) / 255.0;
  }
}

public struct MarkersKeyframe {
  public let at: Float;
  public let color: Uint32;
  public let scale: Float;
  public let rotation: Float;
  public let easing: Int32;
}

public struct MarkersValue {
  public let r: Float;
  public let g: Float;
  public let b: Float;
  public let scale: Float;
  public let rotation: Float;
}

public class MarkersMappinData extends GameplayRoleMappinData {
  public let id: String;
  public let title: String;
  public let description: String;
  public let icon: CName;
  public let color: Uint32;
  public let scale: Float;
  public let rotation: Float;
  public let distance: Float;
  public let zoomMin: Int32;
  public let zoomMax: Int32;
  public let surfaceMask: Int32;
  public let visible: Bool;
  public let durationMs: Float;
  public let loop: Bool;
  public let startedAt: Float;
  public let keys: array<MarkersKeyframe>;
}

public class MarkersRecord {
  public let id: String;
  public let mappin: NewMappinID;
  public let data: ref<MarkersMappinData>;
  public let position: Vector4;
  public let active: Bool;
  public let registered: Bool;
  public let registeredMask: Int32;
}

public abstract class MarkersColor {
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

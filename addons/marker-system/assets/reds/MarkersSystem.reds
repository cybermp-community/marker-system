public class MarkersSystem extends ScriptableSystem {
  private let m_mappinSystem: ref<MappinSystem>;
  private let m_records: array<ref<MarkersRecord>>;

  public let zoomLevel: Int32;
  public let hasZoom: Bool;

  public static func Get() -> ref<MarkersSystem> {
    let container = GameInstance.GetScriptableSystemsContainer(GetGameInstance());
    if !IsDefined(container) {
      return null;
    };
    return container.Get(n"MarkersSystem") as MarkersSystem;
  }

  /** Monotonic seconds since the game instance started: the animation clock. */
  public static func NowSeconds() -> Float {
    return EngineTime.ToFloat(GameInstance.GetSimTime(GetGameInstance()));
  }

  private final func OnPlayerAttach(request: ref<PlayerAttachRequest>) -> Void {
    this.EnsureMappinSystem();
  }

  public func EnsureMappinSystem() -> Bool {
    if !IsDefined(this.m_mappinSystem) {
      this.m_mappinSystem = GameInstance.GetMappinSystem(this.GetGameInstance());
    };
    return IsDefined(this.m_mappinSystem);
  }

  public func BeginMarker(id: String, title: String, description: String, icon: String, position: Vector4, color: Uint32) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if IsDefined(record) {
      record.data.title = title;
      record.data.description = description;
      record.data.icon = StringToName(icon);
      record.data.color = color;
      record.position = position;
      return true;
    };
    let data: ref<MarkersMappinData> = new MarkersMappinData();
    data.id = id;
    data.title = title;
    data.description = description;
    data.icon = StringToName(icon);
    data.color = color;
    data.scale = 1.0;
    data.rotation = 0.0;
    data.distance = 100.0;
    data.zoomMin = -1;
    data.zoomMax = -1;
    data.surfaceMask = 7;
    data.visible = true;
    data.durationMs = 0.0;
    data.loop = true;
    data.startedAt = MarkersSystem.NowSeconds();
    data.m_isQuest = true;
    data.m_showOnMiniMap = true;
    data.m_textureID = t"MappinIcons.GenericDeviceMappin";
    data.m_gameplayRole = EGameplayRole.FastTravel;
    let created: ref<MarkersRecord> = new MarkersRecord();
    created.id = id;
    created.data = data;
    created.position = position;
    created.active = true;
    created.registered = false;
    created.registeredMask = 0;
    ArrayPush(this.m_records, created);
    return true;
  }

  public func StyleMarker(id: String, scale: Float, rotation: Float, distance: Float, zoomMin: Int32, zoomMax: Int32, surfaceMask: Int32, durationMs: Float) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    record.data.scale = scale;
    record.data.rotation = rotation;
    record.data.distance = distance;
    record.data.zoomMin = zoomMin;
    record.data.zoomMax = zoomMax;
    record.data.surfaceMask = surfaceMask;
    record.data.durationMs = durationMs;
    record.data.m_range = distance;
    return true;
  }

  public func SetMarkerFlags(id: String, loop: Bool, keyCount: Int32, throughWalls: Bool) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    record.data.loop = loop;
    record.data.m_visibleThroughWalls = throughWalls;
    ArrayClear(record.data.keys);
    record.data.startedAt = MarkersSystem.NowSeconds();
    return true;
  }

  public func SetKey(id: String, index: Int32, at: Float, color: Uint32, scale: Float, rotation: Float, easing: Int32) -> Void {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) || index < 0 {
      return;
    };
    while ArraySize(record.data.keys) <= index {
      let filler: MarkersKeyframe;
      filler.at = 0.0;
      filler.color = record.data.color;
      filler.scale = record.data.scale;
      filler.rotation = record.data.rotation;
      filler.easing = 0;
      ArrayPush(record.data.keys, filler);
    };
    let key: MarkersKeyframe;
    key.at = at;
    key.color = color;
    key.scale = scale;
    key.rotation = rotation;
    key.easing = easing;
    record.data.keys[index] = key;
  }

  public func CommitMarker(id: String) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) || !this.EnsureMappinSystem() {
      return false;
    };
    if record.registered && record.registeredMask != record.data.surfaceMask {
      this.m_mappinSystem.UnregisterMappin(record.mappin);
      record.registered = false;
    };
    if record.registered {
      this.m_mappinSystem.SetMappinPosition(record.mappin, record.position);
      return true;
    };
    record.data.startedAt = MarkersSystem.NowSeconds();
    record.mappin = this.Register(id, record.position, record.data);
    record.registered = true;
    record.registeredMask = record.data.surfaceMask;
    return true;
  }

  /** One-off change outside the timeline: recolour, rescale, rotate. */
  public func PaintMarker(id: String, color: Uint32, scale: Float, rotation: Float) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    record.data.color = color;
    record.data.scale = scale;
    record.data.rotation = rotation;
    record.data.Refresh();
    return true;
  }

  public func RemoveMarker(id: String) -> Void {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return;
    };
    if this.EnsureMappinSystem() {
      this.m_mappinSystem.UnregisterMappin(record.mappin);
    };
    let index: Int32 = 0;
    while index < ArraySize(this.m_records) {
      if this.m_records[index] == record {
        ArrayErase(this.m_records, index);
        return;
      };
      index = index + 1;
    };
  }

  public func SetVisible(id: String, visible: Bool) -> Void {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) || !this.EnsureMappinSystem() {
      return;
    };
    record.data.visible = visible;
    record.active = visible;
    this.m_mappinSystem.SetMappinActive(record.mappin, visible);
  }

  public func Clear() -> Void {
    if this.EnsureMappinSystem() {
      let index: Int32 = ArraySize(this.m_records) - 1;
      while index >= 0 {
        this.m_mappinSystem.UnregisterMappin(this.m_records[index].mappin);
        index = index - 1;
      };
    };
    ArrayClear(this.m_records);
  }

  public func SetZoomLevel(level: Int32) -> Void {
    this.zoomLevel = level;
    this.hasZoom = true;
  }

  public func IsZoomVisible(data: ref<MarkersMappinData>) -> Bool {
    if data.zoomMin < 0 && data.zoomMax < 0 {
      return true;
    };
    let level: Int32 = this.zoomLevel;
    if !this.hasZoom {
      level = 0;
    };
    if data.zoomMin >= 0 && level < data.zoomMin {
      return false;
    };
    if data.zoomMax >= 0 && level > data.zoomMax {
      return false;
    };
    return true;
  }

  public func HasZoomRange(data: ref<MarkersMappinData>) -> Bool {
    return data.zoomMin >= 0 || data.zoomMax >= 0;
  }

  public func FindRecord(id: String) -> ref<MarkersRecord> {
    for record in this.m_records {
      if Equals(record.id, id) {
        return record;
      };
    };
    return null;
  }

  /**
   * Values at the current moment: the two surrounding keyframes interpolated
   * with the easing of the earlier one. No keyframes means the base values.
   */
  public func ValueAt(data: ref<MarkersMappinData>) -> MarkersValue {
    let value: MarkersValue;
    value.r = MarkersColor.Red(data.color);
    value.g = MarkersColor.Green(data.color);
    value.b = MarkersColor.Blue(data.color);
    value.scale = data.scale;
    value.rotation = data.rotation;
    let count: Int32 = ArraySize(data.keys);
    if count == 0 || data.durationMs <= 0.0 {
      return value;
    };

    let duration: Float = data.durationMs / 1000.0;
    let elapsed: Float = MarkersSystem.NowSeconds() - data.startedAt;
    if elapsed < 0.0 {
      elapsed = 0.0;
    };
    let t: Float = elapsed / duration;
    if data.loop {
      t = t - Cast<Float>(FloorF(t));
    } else if t > 1.0 {
      t = 1.0;
    };

    let from: MarkersKeyframe = data.keys[0];
    let to: MarkersKeyframe = data.keys[count - 1];
    let index: Int32 = 0;
    while index < count - 1 {
      if t >= data.keys[index].at && t <= data.keys[index + 1].at {
        from = data.keys[index];
        to = data.keys[index + 1];
        break;
      };
      index = index + 1;
    };

    let span: Float = to.at - from.at;
    let local: Float = 0.0;
    if span > 0.0 {
      local = (t - from.at) / span;
    };
    let eased: Float = MarkersSystem.Ease(from.easing, local);
    value.r = MarkersSystem.Lerp(MarkersColor.Red(from.color), MarkersColor.Red(to.color), eased);
    value.g = MarkersSystem.Lerp(MarkersColor.Green(from.color), MarkersColor.Green(to.color), eased);
    value.b = MarkersSystem.Lerp(MarkersColor.Blue(from.color), MarkersColor.Blue(to.color), eased);
    value.scale = MarkersSystem.Lerp(from.scale, to.scale, eased);
    value.rotation = MarkersSystem.Lerp(from.rotation, to.rotation, eased);
    return value;
  }

  public static func Lerp(a: Float, b: Float, t: Float) -> Float {
    return a + (b - a) * t;
  }

  public static func Ease(easing: Int32, t: Float) -> Float {
    if t < 0.0 {
      return 0.0;
    };
    if t > 1.0 {
      return 1.0;
    };
    if easing == 1 {
      return t * t;
    };
    if easing == 2 {
      return 1.0 - (1.0 - t) * (1.0 - t);
    };
    if easing == 3 {
      if t < 0.5 {
        return 2.0 * t * t;
      };
      return 1.0 - 2.0 * (1.0 - t) * (1.0 - t);
    };
    if easing == 4 {
      return (1.0 - CosF(3.14159265 * t)) / 2.0;
    };
    if easing == 5 {
      if t >= 1.0 {
        return 1.0;
      };
      return 0.0;
    };
    return t;
  }

  private func Register(id: String, position: Vector4, data: ref<MarkersMappinData>) -> NewMappinID {
    let info: MappinData;
    info.mappinType = MarkersSystem.MappinTypeFor();
    info.variant = gamedataMappinVariant.CPO_PingGoHereVariant;
    info.active = data.visible;
    info.visibleThroughWalls = data.m_visibleThroughWalls;
    info.debugCaption = id;
    info.scriptData = data;
    return this.m_mappinSystem.RegisterMappin(info, position);
  }

  /**
   * One definition for every marker, the way the mod that worked did it: a
   * variant maps to a single definition, and several definitions on one variant
   * stop the world-map filter group from resolving.
   */
  private static func MappinTypeFor() -> TweakDBID {
    return t"Mappins.MarkersMappinDefinition";
  }
}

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

  /** Monotonic seconds since the game instance started. */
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

  public func UpsertMarker(id: String, title: String, description: String, icon: String, position: Vector4, color: Uint32, scale: Float, rotation: Float, distance: Float, zoomMin: Int32, zoomMax: Int32, surfaceMask: Int32, durationMs: Float, loop: Bool) -> Bool {
    if surfaceMask <= 0 || !this.EnsureMappinSystem() {
      return false;
    };

    let record: ref<MarkersRecord> = this.FindRecord(id);
    if IsDefined(record) {
      record.data.title = title;
      record.data.description = description;
      record.data.icon = StringToName(icon);
      record.data.color = color;
      record.data.scale = scale;
      record.data.rotation = rotation;
      record.data.distance = distance;
      record.data.zoomMin = zoomMin;
      record.data.zoomMax = zoomMax;
      record.data.durationMs = durationMs;
      record.data.loop = loop;
      ArrayClear(record.data.keys);
      record.data.startedAt = MarkersSystem.NowSeconds();
      record.data.m_range = distance;
      if !Equals(record.position, position) {
        record.position = position;
        this.m_mappinSystem.SetMappinPosition(record.mappin, position);
      };
      if record.data.surfaceMask != surfaceMask {
        this.m_mappinSystem.UnregisterMappin(record.mappin);
        record.data.surfaceMask = surfaceMask;
        record.mappin = this.Register(id, position, record.data);
      };
      return true;
    };

    let data: ref<MarkersMappinData> = new MarkersMappinData();
    data.m_isQuest = true;
    data.m_visibleThroughWalls = false;
    data.m_range = distance;
    data.m_gameplayRole = EGameplayRole.FastTravel;
    data.m_textureID = t"MappinIcons.GenericDeviceMappin";
    data.m_showOnMiniMap = true;
    data.id = id;
    data.title = title;
    data.description = description;
    data.icon = StringToName(icon);
    data.color = color;
    data.scale = scale;
    data.rotation = rotation;
    data.distance = distance;
    data.zoomMin = zoomMin;
    data.zoomMax = zoomMax;
    data.surfaceMask = surfaceMask;
    data.visible = true;
    data.durationMs = durationMs;
    data.loop = loop;
    data.startedAt = MarkersSystem.NowSeconds();

    let created: ref<MarkersRecord> = new MarkersRecord();
    created.id = id;
    created.data = data;
    created.position = position;
    created.active = true;
    created.mappin = this.Register(id, position, data);
    ArrayPush(this.m_records, created);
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


  public func DebugCreate() -> Bool {
    let data: ref<MarkersMappinData> = new MarkersMappinData();
    data.id = "debug";
    data.title = "debug";
    data.description = "";
    data.icon = n"MappinIcons.GenericDeviceMappin";
    data.color = 4294901760u;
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
    return IsDefined(data);
  }

  public func DebugRegister() -> Bool {
    if !this.EnsureMappinSystem() {
      return false;
    };
    let player = GetPlayer(this.GetGameInstance());
    if !IsDefined(player) {
      return false;
    };
    let data: ref<MarkersMappinData> = new MarkersMappinData();
    data.id = "debug";
    data.icon = n"MappinIcons.GenericDeviceMappin";
    data.color = 4294901760u;
    data.scale = 1.0;
    data.distance = 100.0;
    data.zoomMin = -1;
    data.zoomMax = -1;
    data.surfaceMask = 7;
    data.visible = true;
    let info: MappinData;
    info.mappinType = t"Mappins.MarkersMappin7";
    info.variant = gamedataMappinVariant.CPO_PingGoHereVariant;
    info.active = true;
    info.debugCaption = "debug";
    info.scriptData = data;
    this.m_mappinSystem.RegisterMappin(info, player.GetWorldPosition());
    return true;
  }


  /** Registers one marker with progressively more of the vanilla fields set. */
  public func DebugRegisterVariant(variant: Int32) -> Bool {
    if !this.EnsureMappinSystem() {
      return false;
    };
    let player = GetPlayer(this.GetGameInstance());
    if !IsDefined(player) {
      return false;
    };
    let data: ref<MarkersMappinData> = new MarkersMappinData();
    data.id = "debug-" + ToString(variant);
    data.icon = n"MappinIcons.GenericDeviceMappin";
    data.color = 4294901760u;
    data.scale = 1.0;
    data.distance = 100.0;
    data.zoomMin = -1;
    data.zoomMax = -1;
    data.surfaceMask = 7;
    data.visible = true;
    if variant >= 5 {
      data.m_showOnMiniMap = true;
    };
    if variant >= 6 {
      data.m_isQuest = true;
    };
    if variant >= 7 {
      data.m_textureID = t"MappinIcons.GenericDeviceMappin";
    };
    if variant >= 8 {
      data.m_range = 100.0;
      data.m_gameplayRole = EGameplayRole.FastTravel;
    };
    let info: MappinData;
    info.mappinType = t"Mappins.MarkersMappin7";
    info.variant = gamedataMappinVariant.CPO_PingGoHereVariant;
    info.active = true;
    info.debugCaption = "debug-" + ToString(variant);
    info.scriptData = data;
    this.m_mappinSystem.RegisterMappin(info, player.GetWorldPosition());
    return true;
  }

  /** The real path: exactly what the bridge calls, with fixed arguments. */
  public func DebugFullUpsert() -> Bool {
    let player = GetPlayer(this.GetGameInstance());
    if !IsDefined(player) {
      return false;
    };
    let position: Vector4 = player.GetWorldPosition();
    return this.UpsertMarker("debug-full", "Debug", "", "MappinIcons.GenericDeviceMappin", position, 4294901760u, 1.0, 0.0, 100.0, -1, -1, 7, 0.0, true);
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

  /** Current animated values for the marker, or its base values when it has no timeline. */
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
    info.mappinType = MarkersSystem.MappinTypeFor(data.surfaceMask);
    info.variant = gamedataMappinVariant.CPO_PingGoHereVariant;
    info.active = data.visible;
    info.visibleThroughWalls = false;
    info.debugCaption = id;
    info.scriptData = data;
    return this.m_mappinSystem.RegisterMappin(info, position);
  }

  private static func MappinTypeFor(mask: Int32) -> TweakDBID {
    switch mask {
      case 1: return t"Mappins.MarkersMappin1";
      case 2: return t"Mappins.MarkersMappin2";
      case 3: return t"Mappins.MarkersMappin3";
      case 4: return t"Mappins.MarkersMappin4";
      case 5: return t"Mappins.MarkersMappin5";
      case 6: return t"Mappins.MarkersMappin6";
      default: return t"Mappins.MarkersMappin7";
    };
  }
}

public class MarkerTickCallback extends DelayCallback {
  public func Call() -> Void {
    let system: ref<MarkerRegistry> = MarkerRegistry.Get();
    if IsDefined(system) {
      system.Tick();
    };
  }
}

public class MarkerRegistry extends ScriptableSystem {
  private let m_mappinSystem: ref<MappinSystem>;
  private let m_records: array<ref<MarkersRecord>>;
  private let m_ticking: Bool;

  public let zoomLevel: Int32;
  public let zoom: Float;
  public let zoomSeen: Bool;
  public let hasZoom: Bool;
  public let zoomTotal: Int32;

  public static func Get() -> ref<MarkerRegistry> {
    let container = GameInstance.GetScriptableSystemsContainer(GetGameInstance());
    if !IsDefined(container) {
      return null;
    };
    return container.Get(n"MarkerRegistry") as MarkerRegistry;
  }

  /** Animation time in game-simulation seconds. */
  public static func NowSeconds() -> Float {
    return EngineTime.ToFloat(GameInstance.GetSimTime(GetGameInstance()));
  }

  private final func OnPlayerAttach(request: ref<PlayerAttachRequest>) -> Void {
    this.EnsureMappinSystem();
  }

  /** Starts the animation tick; harmless to call repeatedly. */
  public func EnsureTick() -> Void {
    if this.m_ticking {
      return;
    };
    this.m_ticking = true;
    this.ScheduleTick();
  }

  private func ScheduleTick() -> Void {
    let delay: ref<DelaySystem> = GameInstance.GetDelaySystem(this.GetGameInstance());
    if !IsDefined(delay) {
      this.m_ticking = false;
      return;
    };
    delay.DelayCallback(new MarkerTickCallback(), 0.05, false);
  }

  /** Refreshes markers with an animation, visibility mask, distance limit, or zoom bounds. */
  public func Tick() -> Void {
    this.ScheduleTick();
    for record in this.m_records {
      if record.data.surfaceMask != 7 || (record.data.durationMs > 0.0 && ArraySize(record.data.keys) > 0) || record.data.distance > 0.0 || record.data.mapDistance > 0.0 || record.data.minDistance > 0.0 || record.data.minMapDistance > 0.0 || record.data.zoomMin >= 0.0 || record.data.zoomMax >= 0.0 {
        record.data.Refresh();
      };
    };
  }

  public func EnsureMappinSystem() -> Bool {
    if !IsDefined(this.m_mappinSystem) {
      this.m_mappinSystem = GameInstance.GetMappinSystem(this.GetGameInstance());
    };
    return IsDefined(this.m_mappinSystem);
  }

  public func BeginMarker(id: String, title: String, description: String, icon: String, position: Vector4, color: String) -> Bool {
    let packed: Uint32 = MarkersColor.Parse(color);
    let part: String = icon;
    if StrLen(part) == 0 {
      part = "apartment";
    };
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if IsDefined(record) {
      ArrayClear(record.data.keys);
      record.data.startedAt = MarkerRegistry.NowSeconds();
      record.data.title = title;
      record.data.description = description;
      record.data.icon = StringToName(part);
      record.data.color = packed;
      record.position = position;
      record.data.position = position;
      return true;
    };
    let data: ref<MarkersMappinData> = new MarkersMappinData();
    data.id = id;
    data.title = title;
    data.description = description;
    data.icon = StringToName(part);
    data.color = packed;
    data.scale = 1.0;
    data.rotation = 0.0;
    data.distance = 0.0;
    data.mapDistance = 0.0;
    data.minDistance = 0.0;
    data.minMapDistance = 0.0;
    data.zoomMin = -1.0;
    data.zoomMax = -1.0;
    data.surfaceMask = 7;
    data.visible = true;
    data.position = position;
    data.durationMs = 0.0;
    data.loop = true;
    data.startedAt = MarkerRegistry.NowSeconds();
    data.m_isQuest = true;
    data.m_showOnMiniMap = true;
    data.m_textureID = t"MappinIcons.GenericDeviceMappin";
    data.textureId = data.m_textureID;
    this.EnsureTick();
    data.m_gameplayRole = EGameplayRole.FastTravel;
    let created: ref<MarkersRecord> = new MarkersRecord();
    created.id = id;
    created.data = data;
    created.position = position;
    created.active = true;
    created.registered = false;
    created.surfaceMask = 7;
    ArrayPush(this.m_records, created);
    return true;
  }

  /** Sets the 3D and the map visibility radii; values at or below zero are unlimited. */
  public func SetMarkerDistance(id: String, world: Float, map: Float) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    record.data.distance = world < 0.0 ? 0.0 : world;
    record.data.mapDistance = map < 0.0 ? 0.0 : map;
    this.EnsureTick();
    record.data.Refresh();
    return true;
  }

  /** Sets the inner 3D and map radii; values at or below zero keep no minimum. */
  public func SetMarkerNear(id: String, world: Float, map: Float) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    record.data.minDistance = world < 0.0 ? 0.0 : world;
    record.data.minMapDistance = map < 0.0 ? 0.0 : map;
    this.EnsureTick();
    record.data.Refresh();
    return true;
  }

  public func StyleMarker(id: String, scale: Float, rotation: Float, distance: Float, zoomMin: Float, zoomMax: Float, surfaceMask: Int32, durationMs: Float) -> Bool {
    if surfaceMask < 1 || surfaceMask > 7 {
      return false;
    };
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    record.data.scale = scale;
    if record.data.scale <= 0.0 {
      record.data.scale = 1.0;
    };
    record.data.rotation = rotation;
    record.data.distance = distance;
    record.data.zoomMin = zoomMin;
    record.data.zoomMax = zoomMax;
    record.surfaceMask = surfaceMask;
    record.data.durationMs = durationMs;
    if record.data.durationMs < 0.0 {
      record.data.durationMs = 0.0;
    };
    record.data.m_range = distance;
    return true;
  }

  public func SetMarkerFlags(id: String, loop: Bool, throughWalls: Bool) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    record.data.loop = loop;
    record.data.m_visibleThroughWalls = throughWalls;
    return true;
  }

  public func CommitMarker(id: String) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) || !this.EnsureMappinSystem() {
      return false;
    };
    if record.registered && record.data.surfaceMask != record.surfaceMask {
      this.m_mappinSystem.UnregisterMappin(record.mappin);
      record.registered = false;
    };
    if record.registered {
      this.m_mappinSystem.SetMappinPosition(record.mappin, record.position);
      // Re-applies title, icon, colour and scale to the live views: the engine
      // only re-reads the mappin data when it rebuilds a view.
      record.data.Refresh();
      return true;
    };
    record.data.startedAt = MarkerRegistry.NowSeconds();
    record.data.surfaceMask = record.surfaceMask;
    record.mappin = this.Register(id, record.position, record.data);
    record.registered = true;
    return true;
  }

  public func PaintMarker(id: String, color: Uint32, scale: Float, rotation: Float) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    record.data.color = color;
    record.data.scale = scale;
    if record.data.scale <= 0.0 {
      record.data.scale = 1.0;
    };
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

  /** Stores a TweakDB icon ID. The custom renderers use the atlas part instead. */
  public func SetTextureId(id: String, name: String) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    let textureId: TweakDBID = TDBID.Create(name);
    if !TDBID.IsValid(textureId) {
      return false;
    };
    record.data.textureId = textureId;
    record.data.m_textureID = textureId;
    return true;
  }

  /** Easing curves: 0 linear, 1 in, 2 out, 3 in-out, 4 sine, 5 step. */
  public static func Ease(easing: Int32, t: Float) -> Float {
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
      return 0.5 - 0.5 * CosF(3.14159265 * t);
    };
    if easing == 5 {
      if t < 1.0 {
        return 0.0;
      };
      return 1.0;
    };
    return t;
  }

  /** Clamps `at` to 0..1. Callers must supply keyframes in ascending order. */
  public func AddKey(id: String, at: Float, color: String, scale: Float, rotation: Float, easing: Int32) -> Bool {
    let record: ref<MarkersRecord> = this.FindRecord(id);
    if !IsDefined(record) {
      return false;
    };
    let key: ref<MarkersKey> = new MarkersKey();
    key.at = at;
    if key.at < 0.0 {
      key.at = 0.0;
    };
    if key.at > 1.0 {
      key.at = 1.0;
    };
    key.color = MarkersColor.Parse(color);
    key.scale = scale;
    key.rotation = rotation;
    key.easing = easing;
    ArrayPush(record.data.keys, key);
    this.EnsureTick();
    return true;
  }

  public func Describe() -> String {
    let keys: Int32 = 0;
    let animated: Int32 = 0;
    for record in this.m_records {
      keys = keys + ArraySize(record.data.keys);
      if record.data.durationMs > 0.0 {
        animated = animated + 1;
      };
    };
    let zoom: String = this.zoomSeen ? ToString(this.zoomLevel) + "/" + ToString(this.zoomTotal) + "@" + ToString(this.zoom) : "?";
    return "rec=" + ToString(ArraySize(this.m_records)) + " keys=" + ToString(keys) + " timed=" + ToString(animated) + " zoom=" + zoom;
  }

  public func SetZoomLevels(level: Int32, total: Int32, zoom: Float) -> Void {
    this.zoomTotal = total;
    this.zoom = zoom;
    this.zoomSeen = true;
    this.SetZoomLevel(level);
  }

  public func SetZoomLevel(level: Int32) -> Void {
    if this.hasZoom && this.zoomLevel == level {
      return;
    };
    this.zoomLevel = level;
    this.hasZoom = true;
    for record in this.m_records {
      record.data.Refresh();
    };
  }

  /** Force a refresh even if the map reopens at the same zoom level. */
  public func ResetZoom() -> Void {
    this.hasZoom = false;
    for record in this.m_records {
      record.data.lastZoomVisible = !record.data.lastZoomVisible;
    };
  }

  /** Bounds are in the map's own zoom units (`GetCurrentZoom()`), not level steps. */
  public func IsZoomVisible(data: ref<MarkersMappinData>) -> Bool {
    if data.zoomMin < 0.0 && data.zoomMax < 0.0 {
      return true;
    };
    let zoom: Float = this.zoom;
    if !this.zoomSeen {
      return false;
    };
    if data.zoomMin >= 0.0 && zoom < data.zoomMin {
      return false;
    };
    if data.zoomMax >= 0.0 && zoom > data.zoomMax {
      return false;
    };
    return true;
  }

  public func HasZoomRange(data: ref<MarkersMappinData>) -> Bool {
    return data.zoomMin >= 0.0 || data.zoomMax >= 0.0;
  }

  public func FindRecord(id: String) -> ref<MarkersRecord> {
    for record in this.m_records {
      if Equals(record.id, id) {
        return record;
      };
    };
    return null;
  }

  private func Register(id: String, position: Vector4, data: ref<MarkersMappinData>) -> NewMappinID {
    let info: MappinData;
    info.mappinType = MarkerRegistry.MappinTypeFor();
    info.variant = gamedataMappinVariant.CPO_PingGoHereVariant;
    info.active = data.visible;
    info.visibleThroughWalls = data.m_visibleThroughWalls;
    info.debugCaption = id;
    info.scriptData = data;
    return this.m_mappinSystem.RegisterMappin(info, position);
  }

  /**
   * The world-map filter group needs a single mappin definition for this variant.
   */
  private static func MappinTypeFor() -> TweakDBID {
    return t"Mappins.MarkersMappinDefinition";
  }
}

import SwiftUI

#if os(macOS)
  import CryptoKit
#endif

enum Problem: Error {
  case connection
  case rejected(String)
}

enum Transport {
  static func fetch(_ key: String, id: String? = nil, backup: Bool = false) async throws -> Data {
    guard
      [
        "state", "observations", "feed", "water", "mist", "drop", "meadowMist", "heathMist",
        "attach", "detach", "drain", "resume",
      ].contains(key),
      id.map({ UUID(uuidString: $0) != nil }) ?? true
    else { throw Problem.connection }
    let data: Data
    let status: Int
    #if os(macOS)
      (data, status) = try await Task.detached {
        let process = Process()
        let pipe = Pipe()
        process.executableURL = URL(fileURLWithPath: "/usr/bin/ssh")
        var curl = "curl -sS --max-time 10 --unix-socket /run/formica/server.sock"
        if let id { curl += " -X POST -H X-Formica:1 -H X-Formica-Id:" + id }
        if backup { curl += " -H X-Formica-Snapshot:1" }
        curl += " -w '%{http_code}' http://localhost/api/" + key
        process.arguments = [
          "-T", "-o", "BatchMode=yes", "-o", "ConnectTimeout=6", "-o", "ServerAliveInterval=5",
          "-o", "ServerAliveCountMax=2", "--", "pi5", curl,
        ]
        process.standardOutput = pipe
        process.standardError = FileHandle.nullDevice
        try process.run()
        let raw = pipe.fileHandleForReading.readDataToEndOfFile()
        process.waitUntilExit()
        guard process.terminationStatus == 0,
          let code = Int(String(decoding: raw.suffix(3), as: UTF8.self))
        else { throw Problem.connection }
        return (Data(raw.dropLast(3)), code)
      }.value
    #else
      guard let server = Bundle.main.object(forInfoDictionaryKey: "FormicaServer") as? String,
        let url = URL(string: "https://\(server)/api/" + key)
      else { throw Problem.connection }
      var req = URLRequest(
        url: url,
        cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
      req.setValue("2", forHTTPHeaderField: "X-Formica-App")
      if let id {
        req.httpMethod = "POST"
        req.setValue(id, forHTTPHeaderField: "X-Formica-Id")
      }
      let (body, response) = try await URLSession.shared.data(for: req)
      data = body
      status = (response as? HTTPURLResponse)?.statusCode ?? 0
    #endif
    if status == 409 {
      let info = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
      throw Problem.rejected(info?["error"] as? String ?? "Aktion nicht verfügbar.")
    }
    guard status == 200 else { throw Problem.connection }
    return data
  }

  #if os(macOS)
    static func save(_ raw: String) throws {
      func checked(_ s: String) -> Bool {
        guard let marker = s.range(of: ",\"sha256\":\"", options: .backwards), s.hasSuffix("\"}")
        else { return false }
        let body = String(s[..<marker.lowerBound]) + "}"
        let digest = SHA256.hash(data: Data(body.utf8)).map { String(format: "%02x", $0) }.joined()
        return s[marker.upperBound...].dropLast(2) == digest
      }
      let folder = URL.applicationSupportDirectory.appending(path: "Formica")
      try FileManager.default.createDirectory(
        at: folder, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
      let target = folder.appending(path: "latest.json")
      guard checked(raw) else { throw Problem.connection }
      if FileManager.default.fileExists(atPath: target.path) {
        guard checked(try String(contentsOf: target, encoding: .utf8)) else {
          throw Problem.connection
        }
      }
      try Data(raw.utf8).write(to: target, options: .atomic)
    }
  #endif
}

@MainActor final class Colony: ObservableObject {
  @Published var language =
    Language(rawValue: UserDefaults.standard.string(forKey: "formica.language") ?? "") ?? .de
  {
    didSet { UserDefaults.standard.set(language.rawValue, forKey: "formica.language") }
  }
  @Published var state: State?
  @Published var sceneData: Data?
  @Published var archive: Archive?
  @Published var orbit = false
  @Published var trails = false
  @Published var expanded = false
  @Published var online = false
  @Published var busy = false
  @Published var loadingReport = false
  @Published var backupFailed = false
  @Published var notice: String?
  @Published var reportIssue: String?
  @Published var selected = 0
  @Published var camera = "nest"
  @Published var parameter = ""
  @Published var command = 0
  @Published var pinned: Stamp?
  @Published var pending: Care?
  var commandKey = "nest"
  var previous: Stamp?
  var exportURL: URL?
  private var lastSuccess = Date.distantPast, lastBackup = Date.distantPast
  private let prefs = UserDefaults.standard
  private var visitKey: String { "visit.\(state?.start ?? 0)" }
  private var pinKey: String { "pin.\(state?.start ?? 0)" }
  private var cache: URL { URL.cachesDirectory.appending(path: "Formica-last.json") }
  private var reading = false
  init() {
    #if targetEnvironment(simulator)
      selected = prefs.integer(forKey: "InitialTab")
    #endif
    if let raw = try? Data(contentsOf: cache) {
      state = try? JSONDecoder().decode(State.self, from: raw)
    }
  }
  func aim(_ target: String, _ id: String = "") {
    if !["plus", "minus", "trails", "orbit"].contains(target) {
      camera = target
      parameter = id
    }
    if target == "orbit" { orbit.toggle() }
    if target == "trails" { trails.toggle() }
    commandKey = target
    command += 1
    #if os(iOS)
      selected = 0
    #endif
  }
  func watch(_ laid: Stamp) {
    pinned = laid
    prefs.set(laid, forKey: pinKey)
    aim("egg", String(laid))
  }
  func refresh(_ action: Care? = nil) async {
    if action != nil && reading && !busy {
      while reading && !Task.isCancelled { try? await Task.sleep(for: .milliseconds(120)) }
      if Task.isCancelled { return }
    }
    guard !busy, !reading else { return }
    if let action {
      guard online, let live = state, live.health > 0,
        live.care(language).contains(where: { $0.id == action.id && $0.allowed }),
        Date().timeIntervalSince(lastSuccess) < 35
      else {
        notice = "Bitte aktuellen Stand prüfen und erneut bestätigen."
        await refresh()
        return
      }
    }
    reading = true
    busy = action != nil
    defer {
      reading = false
      busy = false
    }
    let op = action?.id ?? "state"
    let key = "request.\(state?.start ?? 0)." + op
    let requestID =
      action == nil ? nil : prefs.string(forKey: key) ?? UUID().uuidString.lowercased()
    if let requestID { prefs.set(requestID, forKey: key) }
    let wantsBackup = action != nil || Date().timeIntervalSince(lastBackup) > 900
    do {
      let raw = try await Transport.fetch(op, id: requestID, backup: wantsBackup)
      let live = try JSONDecoder().decode(State.self, from: raw)
      guard live.stages.count == 3 else { throw Problem.connection }
      var object = try JSONSerialization.jsonObject(with: raw) as! [String: Any]
      let snapshot = object.removeValue(forKey: "snapshot") as? String
      #if os(macOS)
        if let snapshot {
          do {
            try Transport.save(snapshot)
            lastBackup = Date()
            backupFailed = false
          } catch { backupFailed = true }
        }
      #endif
      let clean = try JSONSerialization.data(withJSONObject: object, options: .sortedKeys)
      if state?.start != live.start {
        archive = nil
        previous = nil
        lastSuccess = .distantPast
        exportURL = nil
      }
      state = live
      if lastSuccess == .distantPast {
        previous = (prefs.object(forKey: visitKey) as? NSNumber)?.int64Value
        pinned = (prefs.object(forKey: pinKey) as? NSNumber)?.int64Value
        prefs.set(live.time, forKey: visitKey)
      }
      if !online || sceneData == nil || action != nil || live.time != lastSceneTime {
        sceneData = clean
        lastSceneTime = live.time
        try? clean.write(to: cache, options: .atomic)
      }
      online = true
      lastSuccess = Date()
      for receipt in live.receipts ?? [] {
        let k = "request.\(live.start)." + receipt.action
        if prefs.string(forKey: k) == receipt.id {
          prefs.removeObject(forKey: k)
          notice =
            action != nil
            ? live.journal.first?.message : "Die letzte Aktion wurde vom Pi bestätigt."
        }
      }
      if action != nil {
        archive = nil
        exportURL = nil
      }
    } catch Problem.rejected(let message) {
      prefs.removeObject(forKey: key)
      notice = message
      online = false
    } catch {
      online = false
      if action != nil {
        notice =
          "Antwort fehlt. Der nächste Abruf prüft die Bestätigung. Es wird nichts automatisch wiederholt."
      }
    }
  }
  private var lastSceneTime: Stamp?
  func loadReport() async {
    guard !loadingReport else { return }
    loadingReport = true
    defer { loadingReport = false }
    do {
      let raw = try await Transport.fetch("observations")
      let reply = try JSONDecoder().decode(ReportResponse.self, from: raw)
      guard reply.archive.start == state?.start else { throw Problem.connection }
      let url = URL.temporaryDirectory.appending(path: "Formica-Beobachtungen.json")
      try raw.write(to: url, options: .atomic)
      exportURL = url
      archive = reply.archive
      reportIssue = reply.archiveSaved ? nil : "Der Pi konnte das Messarchiv nicht sichern."
    } catch { reportIssue = "Bericht gerade nicht erreichbar." }
  }
}

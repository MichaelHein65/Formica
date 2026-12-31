import SwiftUI

typealias Stamp = Int64
func stamp(_ t: Stamp, day: Bool = true) -> String {
  let fmt = DateFormatter()
  fmt.locale = Locale(identifier: "de_DE")
  fmt.timeZone = TimeZone(secondsFromGMT: 3600)
  fmt.dateFormat = day ? "dd.MM.yy · HH:mm" : "HH:mm"
  return fmt.string(from: Date(timeIntervalSince1970: Double(t) / 1000))
}
func num(_ n: Double) -> String {
  String(format: "%.1f", n).replacingOccurrences(of: ".", with: ",")
}
func pct(_ n: Double) -> String { num(n) + " %" }
let roomNames = [
  "eggRoom": "Eikammer", "larvae": "Larvenkammer", "pupae": "Puppenkammer",
  "queen": "Königinnenkammer", "pass": "Königinnenkammer", "eggs": "Königinnenkammer",
  "upper": "Obere Kammer", "end": "Randkammer", "lowerNursery": "Untere Brutkammer",
  "lowerVault": "Untere Puppenkammer",
]
let stages = ["Ei", "Larve", "Puppe"]
let jobs = [
  "dig": "Gräbt", "search": "Erkundet", "food": "Sammelt", "water": "Sucht Wasser",
  "care": "Brutpflege", "queen": "Bei der Königin", "sort": "Bruttransport",
  "waste": "Entsorgt Abfall", "clean": "Körperpflege", "touch": "Kontakt", "share": "Futtertausch",
  "groom": "Pflegt", "patrol": "Im Nest",
]
struct Climate: Decodable {
  let moisture, temp: Double
  let brood: [Int]?
}
struct Entry: Decodable {
  let at: Stamp
  let message: String
}
struct Activity: Decodable { let job: String }
struct Ant: Decodable, Identifiable {
  let id, experience: Int
  let energy, hunger: Double
  let task: Activity?
  let knowsDrop, knowsDish: Bool?
}
struct Brood: Decodable {
  let stage, count: Int
  let place: String
  let laid: Stamp?
  let progress: Double
}
struct Receipt: Decodable { let action, id: String }
struct Season: Decodable {
  let label: String
  let reserves: Double
  let resting: Bool
}
struct AlertInfo: Decodable { let title, text: String }
struct Rate: Decodable { let due: [Double]? }
struct Forecast: Decodable {
  let alerts: [AlertInfo]
  let food, moisture, water: Rate
}
struct Tank: Decodable {
  let moisture: Double
  let connected, draining: Bool?
  let lowerNursery, lowerVault: Int?
}
struct Modules: Decodable { let forest, meadow, heath: Tank }
struct State: Decodable {
  let start, time, now: Stamp
  let health, temp, water, moisture, food, cropPercent, reserve: Double
  let drop: Double?
  let workers, day, meals, deliveries, reservations: Int
  let stages: [Int]
  let season: Season
  let modules: Modules
  let proteinAvailable: Bool
  let journal: [Entry]
  let chambers: [String: Climate]
  let forecast: Forecast?
  let receipts: [Receipt]?
  let ants: [Ant]?
  let broodSites: [Brood]?
  var count: Int { stages.reduce(0, +) }
}
struct Sample: Decodable {
  let at: Stamp
  let rooms: [String: Climate]
  let water, fat: Double
  let deliveries: Int
}
struct Event: Decodable {
  let at: Stamp
  let type: String
  let room, dest, source, reason: String?
  let id, stage, count: Int?
  let laid, since, decision, drop: Stamp?
  let origin, target: Climate?
  var text: String {
    let label =
      [
        "egg": "Ei gelegt", "larva": "Larve geschlüpft", "pupa": "Verpuppt",
        "hatch": "Arbeiterin geschlüpft", "first": "Erstablage", "move": "Umlagerung",
        "mist": "Nest befeuchtet", "water": "Wasser aufgefüllt", "feed": "Schale gefüllt",
        "drop": "Tropfen angeboten",
      ][type] ?? type
    return label + (roomNames[dest ?? room ?? ""].map { " · " + $0 } ?? "")
      + (id.map { " · Nr. \($0)" } ?? "")
  }
}
struct Life: Decodable {
  let laid, known: Stamp
  let count: Int
  let room: String
  let ids: [Int]
  let steps: [Event]
}
struct Worker: Decodable {
  let known: Stamp
  let entered, laid, care, outside, death: Stamp?
}
struct Delivery: Decodable {
  let id: Int
  let source, kind: String
  let amount: Double
  let mark: Double?
}
struct Winter: Decodable {
  let begin, end, outside, firstEgg: Stamp?
  let used: Double
}
struct Daily: Decodable {
  let date, calendar, phase: String
  let used: Double
  let fat: Double?
}
struct Archive: Decodable {
  let start, from, until: Stamp
  let samples: [Sample]
  let lives: [String: Life]
  let workers: [String: Worker]
  let events: [Event]
  let days: [Daily]
  let winters: [Winter]
  let deliveries: [Delivery]?
}
struct ReportResponse: Decodable {
  let archive: Archive
  let archiveSaved: Bool
}
struct Care: Identifiable {
  let id, title, detail, icon: String
  let value: Double?
  let allowed: Bool
  init(
    _ id: String, _ title: String, _ detail: String, _ icon: String, _ value: Double? = nil,
    _ allowed: Bool = true
  ) {
    self.id = id
    self.title = title
    self.detail = detail
    self.icon = icon
    self.value = value
    self.allowed = allowed
  }
}
extension State {
  var care: [Care] {
    func due(_ rate: Rate?) -> String {
      guard let hours = rate?.due, hours.count == 2 else { return "Keine Prognose" }
      if hours[1] < 1 { return "Jetzt prüfen" }
      if hours[0] >= 48 { return "Prüfen in ca. \(Int(hours[0]/24))–\(Int(hours[1]/24)) Tagen" }
      return "Prüfen in ca. \(Int(hours[0]))–\(Int(hours[1])) Stunden"
    }
    let h = modules.heath
    var rows = [
      Care("feed", "Futterschale füllen", due(forecast?.food), "fork.knife", food, food < 80),
      Care("water", "Tränke auffüllen", due(forecast?.water), "drop.fill", water, water < 95),
      Care(
        "mist", "Nest befeuchten", due(forecast?.moisture), "humidity.fill", moisture,
        moisture <= 75),
      Care(
        "drop", "Zuckertropfen anbieten", "Zusätzlicher Zucker am Moos", "leaf.fill",
        (drop ?? 0) * 100 / 6.5, (drop ?? 0) == 0),
      Care(
        "meadowMist", "Wiese befeuchten", "Bodenfeuchte der Wiesenarena", "cloud.rain.fill",
        modules.meadow.moisture, modules.meadow.moisture <= 75),
    ]
    if h.connected == true {
      rows.append(
        Care(
          "heathMist", "Heide befeuchten", "Bodenfeuchte der Heidearena", "cloud.rain.fill",
          h.moisture, h.moisture <= 75))
      if h.draining == true {
        rows.append(Care("resume", "Heide freigeben", "Neue Wege zulassen", "arrow.right"))
      } else if reservations > 0 {
        rows.append(Care("drain", "Heide räumen", "Rückkehr abwarten", "arrow.left"))
      }
      rows.append(
        Care(
          "detach", "Heide abkoppeln", "Reservierte Wege · \(reservations)", "link.badge.plus", nil,
          reservations == 0))
    } else {
      rows.append(Care("attach", "Heide ankoppeln", "Drittes Becken anschließen", "link"))
    }
    return rows
  }
}

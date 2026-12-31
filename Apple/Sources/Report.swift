import Charts
import SwiftUI

struct Report: View {
  @EnvironmentObject var m: Colony
  let s: State
  var body: some View {
    HStack {
      heading("Morgenbericht")
      Spacer()
      if m.loadingReport {
        ProgressView().controlSize(.small)
      } else {
        Button {
          Task { await m.loadReport() }
        } label: {
          Image(systemName: "arrow.clockwise").frame(width: 44, height: 44)
        }.buttonStyle(.plain).accessibilityLabel("Bericht aktualisieren")
      }
    }
    if let message = m.reportIssue { Text(message).foregroundStyle(gold) }
    if let a = m.archive {
      let since = max(a.samples.first?.at ?? a.from, m.previous ?? (a.until - 43_200_000))
      let events = a.events.filter { $0.at > since }
      VStack(alignment: .leading, spacing: 9) {
        Text("Seit " + stamp(since) + " MEZ").font(.caption).foregroundStyle(gold)
        Text("\(events.filter{$0.type=="move"}.count) Umlagerungen").font(.title2)
        if let first = a.samples.first(where: { $0.at >= since }), let last = a.samples.last {
          Text("Tränke   \(num(first.water)) → \(pct(last.water))")
          Text("Lieferungen   +\(last.deliveries-first.deliveries)")
        }
        Text("Stand · " + stamp(a.until) + " MEZ").font(.caption).foregroundStyle(.secondary)
      }.panel()
      ClimateHistory(a: a)
      Biographies(a: a, s: s)
      heading("Versorgung")
      VStack(alignment: .leading, spacing: 9) {
        LabeledContent("Sättigung der Königin", value: pct(s.reserve))
        LabeledContent("Zuckervorrat", value: pct(s.cropPercent))
        LabeledContent("Eiweiß im Nest", value: s.proteinAvailable ? "Ja" : "Nein")
        LabeledContent("Fütterungen der Königin", value: String(s.meals))
        LabeledContent("Körperreserve", value: pct(s.season.reserves))
        if let d = a.days.last {
          LabeledContent("Wasserverbrauch heute", value: num(d.used) + " Pkt.")
        }
        if let rows = a.deliveries {
          let sugar = rows.filter { $0.kind == "sugar" }
          Text("Erfasste Zuckerlieferungen").font(.headline)
          LabeledContent("Futterschale", value: String(sugar.filter { $0.source == "sap" }.count))
          LabeledContent("Moos", value: String(sugar.filter { $0.source == "cliff" }.count))
        }
        ForEach(a.winters.indices, id: \.self) { i in
          let w = a.winters[i]
          Text("Winterruhe · " + (w.begin.map { stamp($0) } ?? "Beginn unbekannt")).font(.headline)
          Text("Wasserverbrauch · \(num(w.used)) Punkte")
          if let t = w.end { Text("Ende · " + stamp(t)) }
          if let t = w.firstEgg { Text("Erstes Ei · " + stamp(t)) }
        }
      }.panel()
      heading("Letzte Ereignisse")
      if a.events.isEmpty {
        Text("Seit Beginn der Aufzeichnung gab es noch kein Ereignis.").foregroundStyle(.secondary)
      }
      ForEach(a.events.indices.suffix(30).reversed(), id: \.self) { i in
        let event = a.events[i]
        VStack(alignment: .leading, spacing: 6) {
          Text(stamp(event.at)).font(.caption).foregroundStyle(gold)
          Text(event.text)
          if let from = event.origin, let to = event.target {
            Text("Feuchte \(num(from.moisture)) → \(pct(to.moisture))")
            Text("Temperatur \(num(from.temp)) → \(num(to.temp)) °C")
          }
        }.panel()
      }
      if let url = m.exportURL {
        ShareLink(item: url) {
          Label("Messdaten teilen · JSON", systemImage: "square.and.arrow.up").frame(minHeight: 44)
        }
      }
    }
  }
}
struct ClimateHistory: View {
  let a: Archive
  @SwiftUI.State private var first = "eggRoom"
  @SwiftUI.State private var second = "pupae"
  @SwiftUI.State private var temperature = false
  func menu(_ key: Binding<String>, _ color: Color) -> some View {
    HStack {
      Circle().fill(color).frame(width: 9, height: 9)
      Picker("Kammer", selection: key) {
        ForEach((a.samples.last?.rooms.keys.sorted() ?? []), id: \.self) { r in
          Text(roomNames[r] ?? r).tag(r)
        }
      }.labelsHidden().pickerStyle(.menu).fixedSize(horizontal:true, vertical:false)
      Spacer()
      if let v = a.samples.last?.rooms[key.wrappedValue] {
        Text(temperature ? num(v.temp) + " °C" : pct(v.moisture)).monospacedDigit()
      }
    }
  }
  var body: some View {
    let rows = a.samples.filter { $0.at >= a.until - 86_400_000 }
    heading("Kammerverlauf")
    VStack(alignment: .leading, spacing: 12) {
      Picker("Messwert", selection: $temperature) {
        Text("Feuchte").tag(false)
        Text("Temperatur").tag(true)
      }.pickerStyle(.segmented)
      menu($first, gold)
      menu($second, mint)
      if let start = rows.first, let end = rows.last, rows.count > 1 {
        Chart {
          ForEach([0, 1], id: \.self) { i in
            ForEach(rows, id: \.at) { x in
              if let room = x.rooms[i == 0 ? first : second] {
                LineMark(
                  x: .value("Zeit", Double(x.at - start.at) / 60000),
                  y: .value("Messwert", temperature ? room.temp : room.moisture),
                  series: .value("Kammer", i)
                )
                .foregroundStyle(i == 0 ? gold : mint)
              }
            }
          }
        }.chartXScale(domain: 0...Double(end.at - start.at) / 60000).chartXAxis(.hidden).chartYScale(domain: .automatic(includesZero: false)).frame(
          height: 140)
        HStack {
          Text(stamp(start.at))
          Spacer()
          Text(stamp(end.at))
        }.font(.caption).foregroundStyle(.secondary)
      } else {
        Text("Warte auf den nächsten Messpunkt.")
      }
    }.panel()
  }
}
struct Biographies: View {
  @EnvironmentObject var m: Colony
  let a: Archive
  let s: State
  @SwiftUI.State private var choice = ""
  var body: some View {
    let eggs = a.lives.keys.sorted()
    let ants = a.workers.keys.compactMap { Int($0) }.sorted()
    let initial =
      m.pinned.map { String($0) }.flatMap { eggs.contains($0) ? $0 : nil } ?? eggs.first ?? ants
      .first.map { "w\($0)" } ?? ""
    let key = choice.isEmpty ? initial : choice
    let worker = key.hasPrefix("w") ? a.workers[String(key.dropFirst())] : nil
    let life = a.lives[worker?.laid.map { String($0) } ?? key]
    heading("Vom Ei zur Sammlerin")
    VStack(alignment: .leading, spacing: 11) {
      Picker("Lebenslauf", selection: Binding(get: { key }, set: { choice = $0 })) {
        ForEach(eggs, id: \.self) { k in
          if let l = a.lives[k] { Text("Ei · " + stamp(l.laid)).tag(k) }
        }
        ForEach(ants, id: \.self) { id in Text("Arbeiterin \(id)").tag("w\(id)") }
      }.pickerStyle(.menu).labelsHidden()
      if let l = life {
        Text("Eiablage · " + stamp(l.laid))
        Text("Erfasst in der " + (roomNames[l.room] ?? l.room)).foregroundStyle(.secondary)
        ForEach(l.steps.indices, id: \.self) { i in
          Text(stamp(l.steps[i].at) + " · " + l.steps[i].text).font(.callout)
        }
        if s.broodSites?.contains(where: { $0.laid == l.laid }) == true {
          Button("Im Nest zeigen und merken") { m.watch(l.laid) }.disabled(!m.online)
        }
        ForEach(l.ids, id: \.self) { id in Button("Zu Arbeiterin \(id)") { choice = "w\(id)" } }
      }
      if let w = worker {
        Text("Erfasst seit " + stamp(w.known))
        if let t = w.entered { Text("Einzug · " + stamp(t)) }
        if let t = w.care { Text("Erste Brutpflege · " + stamp(t)) }
        if let t = w.outside { Text("Erster Ausflug · " + stamp(t)) }
        if let t = w.death { Text("Gestorben · " + stamp(t)) }
        if let id = Int(key.dropFirst()), s.ants?.contains(where: { $0.id == id }) == true {
          Button("Nr. \(id) folgen") { m.aim("follow", String(id)) }.disabled(!m.online)
        }
      }
    }.panel()
  }
}

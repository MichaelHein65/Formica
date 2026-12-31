import Charts
import SwiftUI

struct Report: LocalizedView {
  @EnvironmentObject var m: Colony
  let s: State
  var body: some View {
    HStack {
      heading(tr("Morgenbericht"))
      Spacer()
      if m.loadingReport {
        ProgressView().controlSize(.small)
      } else {
        Button {
          Task { await m.loadReport() }
        } label: {
          Image(systemName: "arrow.clockwise").frame(width: 44, height: 44)
        }.buttonStyle(.plain).accessibilityLabel(tr("Bericht aktualisieren"))
      }
    }
    if let message = m.reportIssue { Text(tr(message)).foregroundStyle(gold) }
    if let a = m.archive {
      let since = max(a.samples.first?.at ?? a.from, m.previous ?? (a.until - 43_200_000))
      let events = a.events.filter { $0.at > since }
      VStack(alignment: .leading, spacing: 9) {
        Text(tr("Seit") + " " + tr.stamp(since) + " " + tr("MEZ")).font(.caption).foregroundStyle(
          gold)
        Text("\(events.filter{$0.type=="move"}.count) " + tr("Umlagerungen")).font(.title2)
        if let first = a.samples.first(where: { $0.at >= since }), let last = a.samples.last {
          Text(tr("Tränke") + "   \(tr.num(first.water)) → \(tr.pct(last.water))")
          Text(tr("Lieferungen") + "   +\(last.deliveries-first.deliveries)")
        }
        Text(tr("Stand") + " · " + tr.stamp(a.until) + " " + tr("MEZ")).font(.caption)
          .foregroundStyle(.secondary)
      }.panel()
      ClimateHistory(a: a)
      Biographies(a: a, s: s)
      heading(tr("Versorgung"))
      VStack(alignment: .leading, spacing: 9) {
        LabeledContent(tr("Sättigung der Königin"), value: tr.pct(s.reserve))
        LabeledContent(tr("Zuckervorrat"), value: tr.pct(s.cropPercent))
        LabeledContent(tr("Eiweiß im Nest"), value: s.proteinAvailable ? tr("Ja") : tr("Nein"))
        LabeledContent(tr("Fütterungen der Königin"), value: String(s.meals))
        LabeledContent(tr("Körperreserve"), value: tr.pct(s.season.reserves))
        if let d = a.days.last {
          LabeledContent(tr("Wasserverbrauch heute"), value: tr.num(d.used) + " " + tr("Pkt."))
        }
        if let rows = a.deliveries {
          let sugar = rows.filter { $0.kind == "sugar" }
          Text(tr("Erfasste Zuckerlieferungen")).font(.headline)
          LabeledContent(
            tr("Futterschale"), value: String(sugar.filter { $0.source == "sap" }.count))
          LabeledContent(tr("Moos"), value: String(sugar.filter { $0.source == "cliff" }.count))
        }
        ForEach(a.winters.indices, id: \.self) { i in
          let w = a.winters[i]
          Text(tr("Winterruhe") + " · " + (w.begin.map { tr.stamp($0) } ?? tr("Beginn unbekannt")))
            .font(.headline)
          Text(tr("Wasserverbrauch") + " · \(tr.num(w.used)) " + tr("Punkte"))
          if let t = w.end { Text(tr("Ende") + " · " + tr.stamp(t)) }
          if let t = w.firstEgg { Text(tr("Erstes Ei") + " · " + tr.stamp(t)) }
        }
      }.panel()
      heading(tr("Letzte Ereignisse"))
      if a.events.isEmpty {
        Text(tr("Seit Beginn der Aufzeichnung gab es noch kein Ereignis.")).foregroundStyle(
          .secondary)
      }
      ForEach(a.events.indices.suffix(30).reversed(), id: \.self) { i in
        let event = a.events[i]
        VStack(alignment: .leading, spacing: 6) {
          Text(tr.stamp(event.at)).font(.caption).foregroundStyle(gold)
          Text(event.text(tr))
          if let from = event.origin, let to = event.target {
            Text(tr("Feuchte") + " \(tr.num(from.moisture)) → \(tr.pct(to.moisture))")
            Text(tr("Temperatur") + " \(tr.num(from.temp)) → \(tr.num(to.temp)) °C")
          }
        }.panel()
      }
      if let url = m.exportURL {
        ShareLink(item: url) {
          Label(tr("Messdaten teilen · JSON"), systemImage: "square.and.arrow.up").frame(
            minHeight: 44)
        }
      }
    }
  }
}
struct ClimateHistory: LocalizedView {
  @EnvironmentObject var m: Colony
  let a: Archive
  @SwiftUI.State private var first = "eggRoom"
  @SwiftUI.State private var second = "pupae"
  @SwiftUI.State private var temperature = false
  func menu(_ key: Binding<String>, _ color: Color) -> some View {
    HStack {
      Circle().fill(color).frame(width: 9, height: 9)
      Picker(tr("Kammer"), selection: key) {
        ForEach((a.samples.last?.rooms.keys.sorted() ?? []), id: \.self) { r in
          Text(tr(roomNames[r] ?? r)).tag(r)
        }
      }.labelsHidden().pickerStyle(.menu).fixedSize(horizontal: true, vertical: false)
      Spacer()
      if let v = a.samples.last?.rooms[key.wrappedValue] {
        Text(temperature ? tr.num(v.temp) + " °C" : tr.pct(v.moisture)).monospacedDigit()
      }
    }
  }
  var body: some View {
    let rows = a.samples.filter { $0.at >= a.until - 86_400_000 }
    heading(tr("Kammerverlauf"))
    VStack(alignment: .leading, spacing: 12) {
      Picker(tr("Messwert"), selection: $temperature) {
        Text(tr("Feuchte")).tag(false)
        Text(tr("Temperatur")).tag(true)
      }.pickerStyle(.segmented)
      menu($first, gold)
      menu($second, mint)
      if let start = rows.first, let end = rows.last, rows.count > 1 {
        Chart {
          ForEach([0, 1], id: \.self) { i in
            ForEach(rows, id: \.at) { x in
              if let room = x.rooms[i == 0 ? first : second] {
                LineMark(
                  x: .value(tr("Zeit"), Double(x.at - start.at) / 60000),
                  y: .value(tr("Messwert"), temperature ? room.temp : room.moisture),
                  series: .value(tr("Kammer"), i)
                )
                .foregroundStyle(i == 0 ? gold : mint)
              }
            }
          }
        }.chartXScale(domain: 0...Double(end.at - start.at) / 60000).chartXAxis(.hidden)
          .chartYScale(domain: .automatic(includesZero: false)).frame(
            height: 140)
        HStack {
          Text(tr.stamp(start.at))
          Spacer()
          Text(tr.stamp(end.at))
        }.font(.caption).foregroundStyle(.secondary)
      } else {
        Text(tr("Warte auf den nächsten Messpunkt."))
      }
    }.panel()
  }
}
struct Biographies: LocalizedView {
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
    heading(tr("Vom Ei zur Sammlerin"))
    VStack(alignment: .leading, spacing: 11) {
      Picker(tr("Lebenslauf"), selection: Binding(get: { key }, set: { choice = $0 })) {
        ForEach(eggs, id: \.self) { k in
          if let l = a.lives[k] { Text(tr("Ei") + " · " + tr.stamp(l.laid)).tag(k) }
        }
        ForEach(ants, id: \.self) { id in Text(tr("Arbeiterin") + " \(id)").tag("w\(id)") }
      }.pickerStyle(.menu).labelsHidden()
      if let l = life {
        Text(tr("Eiablage") + " · " + tr.stamp(l.laid))
        Text(tr("Erfasst in der") + " " + tr(roomNames[l.room] ?? l.room)).foregroundStyle(
          .secondary)
        ForEach(l.steps.indices, id: \.self) { i in
          Text(tr.stamp(l.steps[i].at) + " · " + l.steps[i].text(tr)).font(.callout)
        }
        if s.broodSites?.contains(where: { $0.laid == l.laid }) == true {
          Button(tr("Im Nest zeigen und merken")) { m.watch(l.laid) }.disabled(!m.online)
        }
        ForEach(l.ids, id: \.self) { id in
          Button(tr("Zu Arbeiterin {0}", String(id))) { choice = "w\(id)" }
        }
      }
      if let w = worker {
        Text(tr("Erfasst seit") + " " + tr.stamp(w.known))
        if let t = w.entered { Text(tr("Einzug") + " · " + tr.stamp(t)) }
        if let t = w.care { Text(tr("Erste Brutpflege") + " · " + tr.stamp(t)) }
        if let t = w.outside { Text(tr("Erster Ausflug") + " · " + tr.stamp(t)) }
        if let t = w.death { Text(tr("Gestorben") + " · " + tr.stamp(t)) }
        if let id = Int(key.dropFirst()), s.ants?.contains(where: { $0.id == id }) == true {
          Button(tr("Nr. {0} folgen", String(id))) { m.aim("follow", String(id)) }.disabled(
            !m.online)
        }
      }
    }.panel()
  }
}

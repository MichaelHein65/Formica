import SwiftUI

let pine = Color(red: 0.065, green: 0.096, blue: 0.077)
let gold = Color(red: 0.95, green: 0.79, blue: 0.49)
let mint = Color(red: 0.58, green: 0.84, blue: 0.63)
let tabs = ["Nest", "Pflege", "Bericht", "Chronik"]
let icons = ["ant.fill", "drop.fill", "chart.xyaxis.line", "book.closed.fill"]
extension View {
  func panel() -> some View {
    self.padding(16).frame(maxWidth: .infinity, alignment: .leading)
      .background(.white.opacity(0.055), in: RoundedRectangle(cornerRadius: 18))
  }
}
func heading(_ text: String) -> some View {
  Text(text).font(.system(.title2, design: .serif, weight: .semibold)).padding(.top, 5)
}
@main struct FormicaApp: App {
  @StateObject private var model = Colony()
  var body: some Scene {
    #if os(macOS)
      Window("Formica", id: "formica") {
        Root().environmentObject(model).frame(minWidth: 1000, minHeight: 660)
      }.defaultSize(width: 1360, height: 855).windowStyle(.hiddenTitleBar)
    #else
      WindowGroup { Root().environmentObject(model) }
    #endif
  }
}
@MainActor protocol LocalizedView: View {
  var m: Colony { get }
}
extension LocalizedView {
  var tr: Language { m.language }
}
struct Root: LocalizedView {
  @EnvironmentObject var m: Colony
  @Environment(\.scenePhase) var phase
  var body: some View {
    Group {
      #if os(macOS)
        HStack(alignment: .top, spacing: 22) {
          VStack(spacing: 16) {
            Banner()
            Viewer()
            if !m.expanded, let s = m.state { Metrics(s: s) }
          }.padding(.top, 12)
          if !m.expanded {
            VStack(spacing: 10) {
              Picker(tr("Ansicht"), selection: $m.selected) {
                ForEach(0..<4, id: \.self) { i in Text(tr(tabs[i])).tag(i) }
              }.labelsHidden().pickerStyle(.segmented).controlSize(.large)
              Page(index: m.selected)
            }.frame(width: 380)
          }
        }.padding(24).background(pine)
      #else
        TabView(selection: $m.selected) {
          ForEach(0..<4, id: \.self) { i in
            Page(index: i).tabItem { Label(tr(tabs[i]), systemImage: icons[i]) }.tag(i)
          }
        }
      #endif
    }.environment(\.locale, tr.locale).preferredColorScheme(.dark).tint(gold)
      .task(id: phase) {
        guard phase == .active else { return }
        while !Task.isCancelled {
          await m.refresh()
          if Task.isCancelled { return }
          try? await Task.sleep(for: .seconds(15))
        }
      }
      .task(id: m.selected == 2 && m.online ? m.state?.start : nil) {
        if m.selected == 2 && m.online { await m.loadReport() }
      }
      .alert(
        m.pending.map { $0.title + "?" } ?? "Formica",
        isPresented: Binding(get: { m.pending != nil }, set: { if !$0 { m.pending = nil } }),
        presenting: m.pending
      ) { a in
        Button(tr("Abbrechen"), role: .cancel) {}
        Button(tr("Ausführen")) { Task { await m.refresh(a) } }
      } message: { a in
        Text(tr("Diese Aktion ändert den Spielstand auf dem Raspberry Pi.") + "\n" + a.detail)
      }
      .alert(
        "Formica",
        isPresented: Binding(get: { m.notice != nil }, set: { if !$0 { m.notice = nil } })
      ) {
        Button("OK") { m.notice = nil }
      } message: {
        Text(tr.message(m.notice ?? ""))
      }
  }
}
struct Banner: LocalizedView {
  @EnvironmentObject var m: Colony
  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack(spacing: 5) {
        Image(systemName: "ant.fill").font(.title).foregroundStyle(gold)
        VStack(alignment: .leading, spacing: 2) {
          Text("Formica").lineLimit(1).minimumScaleFactor(0.7).font(
            .system(size: 31, weight: .semibold, design: .serif))
          if let s = m.state {
            Text(tr("Tag") + " \(s.day) · " + tr(s.season.label)).font(.subheadline)
              .foregroundStyle(.secondary)
          }
        }
        Spacer(minLength: 0)
        Menu {
          Picker(tr("Sprache"), selection: $m.language) {
            Text("Deutsch").tag(Language.de)
            Text("English").tag(Language.en)
          }
        } label: {
          HStack(spacing: 4) {
            Image(systemName: "globe")
            Text(tr.rawValue.uppercased()).font(.caption.bold())
          }.frame(minWidth: 44, minHeight: 44)
        }
        #if os(macOS)
          .menuStyle(.borderlessButton)
        #endif
        .fixedSize().accessibilityLabel(tr("Sprache")).help(tr("Sprache"))
        HStack(spacing: 6) {
          Circle().fill(m.online ? mint : gold).frame(width: 7, height: 7)
          Text(m.online ? "Live" : "Offline").font(.caption.bold())
        }.fixedSize().padding(7).background(.white.opacity(0.065), in: Capsule())
        Button {
          Task {
            await m.refresh()
            if m.selected == 2 { await m.loadReport() }
          }
        } label: {
          Image(systemName: "arrow.clockwise").frame(width: 40, height: 44)
        }.accessibilityLabel(tr("Aktualisieren")).buttonStyle(.plain)
      }
      if !m.online {
        #if os(iOS)
          Text(tr("Pi nicht verbunden. Tailscale und Internet prüfen.")).font(.callout)
            .foregroundStyle(
              gold)
        #else
          Text(tr("Pi nicht verbunden. SSH-Zugang zu pi5 prüfen.")).foregroundStyle(gold)
        #endif
        if let s = m.state {
          Text(tr("Letzter Stand") + " · " + tr.stamp(s.time) + " " + tr("MEZ")).font(.caption)
        }
      }
      if m.backupFailed { Text(tr("Lokale Sicherung fehlgeschlagen.")).foregroundStyle(gold) }
    }
  }
}
struct Page: LocalizedView {
  @EnvironmentObject var m: Colony
  let index: Int
  var body: some View {
    ScrollViewReader { proxy in
      ScrollView {
        VStack(alignment: .leading, spacing: 15) {
          #if os(iOS)
            Banner().id("top")
            if index == 0 { Viewer() }
          #endif
          if let s = m.state {
            switch index {
            case 0:
              #if os(iOS)
                Metrics(s: s)
              #endif
              Home(s: s)
            case 1: Pflege(s: s)
            case 2: Report(s: s)
            default:
              heading(tr("Koloniechronik"))
              ForEach(s.journal.indices, id: \.self) { i in
                VStack(alignment: .leading, spacing: 6) {
                  Text(tr.stamp(s.journal[i].at) + " " + tr("MEZ")).foregroundStyle(gold).font(
                    .caption)
                  Text(tr.message(s.journal[i].message))
                }.panel()
              }
            }
          } else {
            Text(tr("Warte auf die Kolonie …")).foregroundStyle(.secondary)
          }
        }.frame(maxWidth: .infinity, alignment: .leading)
          #if os(iOS)
            .padding(.horizontal, 16).padding(.top, 10)
          #else
            .padding(.trailing, 8)
          #endif
          .padding(.bottom, 24)
      }.background(pine.ignoresSafeArea())
        #if os(iOS)
          .refreshable {
            await m.refresh()
            if index == 2 { await m.loadReport() }
          }
          .onChange(of: m.command) { if index == 0 { proxy.scrollTo("top", anchor: .top) } }
        #endif
    }
  }
}
struct Metrics: LocalizedView {
  @EnvironmentObject var m: Colony
  let s: State
  func metric(_ value: String, _ label: String, _ symbol: String) -> some View {
    VStack(spacing: 6) {
      Label(value, systemImage: symbol).font(.system(.title3, design: .rounded, weight: .bold))
        .foregroundStyle(gold)
      Text(label).font(.caption).foregroundStyle(.secondary)
    }.frame(maxWidth: .infinity)
  }
  var body: some View {
    HStack(spacing: 3) {
      metric("\(s.workers)", tr("Arbeiterinnen"), "ant")
      metric("\(s.count)", tr("Brut"), "oval.portrait")
      metric("\(Int(s.health.rounded())) %", tr("Gesundheit"), "heart.fill")
    }.panel()
  }
}
struct Viewer: LocalizedView {
  @EnvironmentObject var m: Colony
  var views: [(String, String)] {
    var v = [
      ("nest", tr("Königin")), ("nursery", tr("Brut")), ("wald", tr("Anlage")),
      ("follow", tr("Sammlerin")),
      ("scout", tr("Späherin")), ("galleries", tr("Grabgänge")), ("mist", "Nest"),
      ("tube", tr("Röhre")),
      ("anlage", tr("Wiese")), ("feed", tr("Futter")), ("water", tr("Tränke")),
      ("drop", tr("Moos")),
      ("spoil", tr("Aushub")),
    ]
    if m.state?.modules.heath.connected == true { v.append(("heath", tr("Heide"))) }
    return v
  }
  var body: some View {
    VStack(spacing: 10) {
      ZStack(alignment: .bottomTrailing) {
        if m.sceneData != nil {
          Habitat(model: m)
        } else {
          Color.white.opacity(0.04).overlay(
            Image(systemName: "ant").font(.largeTitle).foregroundStyle(.secondary))
        }
        if m.online {
          HStack(spacing: 0) {
            tool("orbit", "rotate.3d", tr("Drehen"))
            tool("minus", "minus", tr("Verkleinern"))
            tool("plus", "plus", tr("Vergrößern"))
            Button {
              m.expanded.toggle()
            } label: {
              Image(
                systemName: m.expanded
                  ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right"
              ).frame(width: 44, height: 44)
            }.buttonStyle(.plain).accessibilityLabel(
              m.expanded ? tr("Verkleinern") : tr("Terrarium erweitern"))
          }.background(.black.opacity(0.62), in: Capsule()).padding(10)
        } else {
          pine.opacity(0.85).overlay(Text(tr("Keine Live-Verbindung")))
        }
      }
      #if os(iOS)
        .frame(height: m.expanded ? 470 : 260)
      #else
        .frame(maxWidth: .infinity, maxHeight: .infinity)
      #endif
      .clipShape(RoundedRectangle(cornerRadius: 20))
      ScrollView(.horizontal, showsIndicators: false) {
        HStack(spacing: 7) {
          ForEach(views, id: \.0) { key, name in
            Button {
              m.aim(key)
            } label: {
              Text(name).font(.callout.weight(.medium)).padding(.horizontal, 15).frame(
                minHeight: 44
              )
              .foregroundStyle(m.camera == key ? pine : .white)
              .background(m.camera == key ? gold : .white.opacity(0.075), in: Capsule())
            }.buttonStyle(.plain)
          }
          tool("trails", "point.topleft.down.to.point.bottomright.curvepath", tr("Laufwege"))
        }
      }.disabled(!m.online)
    }
  }
  func tool(_ key: String, _ icon: String, _ label: String) -> some View {
    Button {
      m.aim(key)
    } label: {
      Image(systemName: icon).frame(width: 45, height: 45).contentShape(Rectangle())
    }
    .buttonStyle(.plain).foregroundStyle(
      (key == "orbit" && m.orbit) || (key == "trails" && m.trails) ? gold : .white
    ).accessibilityLabel(label).help(label)
  }
}
struct Alerts: LocalizedView {
  @EnvironmentObject var m: Colony
  let s: State
  var body: some View {
    let items = s.forecast?.alerts ?? []
    VStack(alignment: .leading, spacing: 8) {
      if items.isEmpty {
        Label(
          s.forecast == nil ? tr("Prognose ausstehend") : tr("Kein akuter Pflegebedarf"),
          systemImage: "leaf.fill"
        ).font(.headline).foregroundStyle(mint)
      } else {
        ForEach(items.indices, id: \.self) { i in
          Text(tr(items[i].title)).font(.headline).foregroundStyle(gold)
          Text(tr(items[i].text)).font(.callout)
        }
      }
      Text("Nest \(tr.num(s.temp)) °C   ·   " + tr("Feuchte") + " \(tr.pct(s.moisture))")
        .foregroundStyle(.secondary)
        .font(.callout)
    }.panel()
  }
}
struct Home: LocalizedView {
  @EnvironmentObject var m: Colony
  let s: State
  var body: some View {
    Alerts(s: s)
    heading(tr("Brutentwicklung"))
    VStack(alignment: .leading, spacing: 10) {
      HStack {
        ForEach(0..<3, id: \.self) { i in
          Button {
            m.aim("stage", String(i))
          } label: {
            Text("\(s.stages[i]) " + [tr("Eier"), tr("Larven"), tr("Puppen")][i]).frame(
              maxWidth: .infinity, minHeight: 44
            )
            .background(.white.opacity(0.055), in: RoundedRectangle(cornerRadius: 10))
          }.buttonStyle(.plain)
        }
      }
      ForEach(s.broodSites ?? [], id: \.laid) { b in
        if let t = b.laid {
          Button {
            m.watch(t)
          } label: {
            HStack {
              VStack(alignment: .leading, spacing: 4) {
                Text(tr(stages[b.stage]) + " · " + tr(roomNames[b.place] ?? b.place)).font(
                  .headline)
                Text(tr.stamp(t) + " · " + tr.pct(b.progress * 100)).font(.caption).foregroundStyle(
                  .secondary)
              }
              Spacer()
              Image(systemName: m.pinned == t ? "pin.fill" : "viewfinder").foregroundStyle(gold)
            }.frame(minHeight: 46).contentShape(Rectangle())
          }.buttonStyle(.plain)
        }
      }
    }.panel().disabled(!m.online)
    heading(tr("Kammerklima"))
    VStack(spacing: 0) {
      ForEach(s.chambers.keys.sorted(), id: \.self) { k in
        if let c = s.chambers[k] {
          Button {
            m.aim("room", k)
          } label: {
            HStack {
              Text(tr(roomNames[k] ?? k))
              Spacer()
              Text(tr.num(c.temp) + " °C   " + tr.pct(c.moisture)).monospacedDigit()
                .foregroundStyle(mint)
            }.frame(minHeight: 44).contentShape(Rectangle())
          }.buttonStyle(.plain)
        }
      }
    }.panel().disabled(!m.online)
    heading(tr("Arbeiterinnen"))
    LazyVStack(spacing: 12) {
      ForEach(s.ants ?? []) { ant in
        Button {
          m.aim("follow", String(ant.id))
        } label: {
          HStack {
            Image(systemName: "ant").foregroundStyle(gold)
            VStack(alignment: .leading) {
              Text(tr("Nr.") + " \(ant.id) · " + tr(jobs[ant.task?.job ?? ""] ?? "Im Nest"))
              Text(
                tr("Energie") + " \(Int(100*ant.energy)) % · " + tr("Erfahrung")
                  + " \(ant.experience)"
              ).font(.caption)
                .foregroundStyle(.secondary)
            }
            Spacer()
            Image(systemName: "viewfinder")
          }.frame(minHeight: 44).contentShape(Rectangle())
        }.buttonStyle(.plain)
      }
    }.panel().disabled(!m.online)
  }
}
struct Pflege: LocalizedView {
  @EnvironmentObject var m: Colony
  let s: State
  var body: some View {
    heading(tr("Pflege"))
    Alerts(s: s)
    ForEach(s.care(tr)) { a in
      VStack(alignment: .leading, spacing: 10) {
        HStack {
          Image(systemName: a.icon).foregroundStyle(gold)
          Text(a.title).font(.headline)
          Spacer()
          if let val = a.value { Text(tr.pct(val)).font(.subheadline.monospacedDigit()) }
        }
        if let val = a.value { ProgressView(value: max(0, min(100, val)), total: 100).tint(mint) }
        Text(a.detail).font(.callout).foregroundStyle(.secondary)
        if a.allowed {
          Button {
            m.pending = a
          } label: {
            Text(a.title).fontWeight(.semibold).foregroundStyle(pine)
              .frame(maxWidth: .infinity, minHeight: 44).background(gold, in: Capsule())
          }.buttonStyle(.plain).disabled(!m.online || m.busy || s.health <= 0)
        } else {
          Label(
            a.id == "detach" ? tr("Rückkehr abwarten") : tr("Ausreichend versorgt"),
            systemImage: "checkmark.circle"
          ).font(.caption).foregroundStyle(.secondary)
        }
      }.panel()
    }
  }
}

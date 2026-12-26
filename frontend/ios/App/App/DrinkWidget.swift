import AppIntents
import SwiftUI
import WidgetKit

/*
 * The water and caffeine widget (GmyGymWidgets.swift DrinksWidget). Compiled into the widget
 * extension, which shows it and runs its buttons, and into the app, which draws it for CI's
 * pictures (WidgetPreview.swift) and hands the page the taps (WidgetBridgePlugin.swift pending).
 *
 * The app sends today's water and caffeine (lib/widget-drinks.js); the widget works out the rest
 * by itself so it stays right while the app is closed: a new day starts at zero, the taps not yet
 * brought into the app count at once, and the pace (how much should be in by now, spread from
 * 8:00 to 22:00) moves with the clock.
 */

@available(iOS 17.0, *)
extension WidgetSnapshot {
    struct Drink: Codable, Hashable { var kind: String; var name: String; var ml: Double; var mg: Double }
    struct DrinkLabels: Codable {
        var water: String?
        var glass: String?
        var goalReached: String?
        var onTrack: String?
        var behind: String?
        var caffeine: String?
        var unit: String?
    }
    struct Drinks: Codable {
        var date: String
        var goalMl: Double
        var baseMl: Double?
        var drunkMl: Double
        var caffeineMg: Double
        var limitMg: Double?
        var glassMl: Double
        var oz: Bool?
        var quick: [Drink]?
        var labels: DrinkLabels?
    }
}

// MARK: - the taps waiting for the app

/// The widget's taps the app has not brought in yet ({ id, kind, ml, mg, at, d }, in the App Group).
enum DrinkPending {
    static let key = "widget.pendingDrinks"
    private static let lock = NSLock()
    // A queue the app never drained keeps its newest taps, not every one ever made.
    static let max = 200

    static func all() -> [[String: Any]] {
        lock.lock(); defer { lock.unlock() }
        return read()
    }

    static func add(kind: String, ml: Double, mg: Double, at: Date = Date()) {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: at)
        let item: [String: Any] = [
            "id": UUID().uuidString, "kind": kind, "ml": ml.rounded(), "mg": mg.rounded(),
            "at": (at.timeIntervalSince1970 * 1000).rounded(),
            "d": String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0),
        ]
        lock.lock(); defer { lock.unlock() }
        var list = read()
        list.append(item)
        if list.count > max { list.removeFirst(list.count - max) }
        write(list)
    }

    static func remove(ids: Set<String>) {
        lock.lock(); defer { lock.unlock() }
        write(read().filter { !ids.contains(($0["id"] as? String) ?? "") })
    }

    private static func read() -> [[String: Any]] {
        guard let data = GmyGymGroup.defaults.data(forKey: key),
              let list = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return [] }
        return list
    }

    private static func write(_ list: [[String: Any]]) {
        if let data = try? JSONSerialization.data(withJSONObject: list) { GmyGymGroup.defaults.set(data, forKey: key) }
    }
}

// MARK: - the buttons

/// + Glass: a glass of water (the app's glass, 250 ml or 8 fl oz), without opening the app.
@available(iOS 17.0, *)
struct AddWaterIntent: AppIntent {
    static let title: LocalizedStringResource = "Add a glass of water"
    static let isDiscoverable = false

    @Parameter(title: "Millilitres") var ml: Double

    init() {}
    init(ml: Double) { self.ml = ml }

    func perform() async throws -> some IntentResult {
        if ml > 0 && ml <= 1000 { DrinkPending.add(kind: "water", ml: ml, mg: 0) }
        return .result()
    }
}

/// + coffee (or tea, or whichever the button is for): one of that drink, without opening the app.
@available(iOS 17.0, *)
struct AddDrinkIntent: AppIntent {
    static let title: LocalizedStringResource = "Add a drink"
    static let isDiscoverable = false

    @Parameter(title: "Drink") var kind: String
    @Parameter(title: "Millilitres") var ml: Double
    @Parameter(title: "Caffeine") var mg: Double

    init() {}
    init(kind: String, ml: Double, mg: Double) { self.kind = kind; self.ml = ml; self.mg = mg }

    func perform() async throws -> some IntentResult {
        if DrinksModel.symbols[kind] != nil { DrinkPending.add(kind: kind, ml: ml, mg: mg) }
        return .result()
    }
}

// MARK: - the day as of one moment

@available(iOS 17.0, *)
struct DrinksModel {
    let d: WidgetSnapshot.Drinks?
    let accent: Color
    let date: Date
    let drunkMl: Double
    let caffeineMg: Double
    let goalMl: Double

    /// An SF Symbol for each drink the app knows (core nutrition.js DRINKS).
    static let symbols: [String: String] = [
        "espresso": "cup.and.saucer.fill", "double": "cup.and.saucer.fill", "coffee": "mug.fill",
        "turkish": "cup.and.saucer.fill", "latte": "mug.fill", "tea": "cup.and.heat.waves.fill",
        "green": "leaf.fill", "cola": "takeoutbag.and.cup.and.straw.fill", "energy": "bolt.fill",
    ]
    /// The day the pace is spread over: 8:00 to 22:00.
    static let dayFrom = 8.0, dayUntil = 22.0

    init(snap: WidgetSnapshot?, date: Date, pending: [[String: Any]] = DrinkPending.all()) {
        d = snap?.drinks
        accent = Color(hex: snap?.accent) ?? .gymCobalt
        self.date = date
        let iso = WidgetModel.isoDay(date)
        let sameDay = d?.date == iso
        // The app's count is today's only on its own day; a new day starts at zero.
        var ml = sameDay ? (d?.drunkMl ?? 0) : 0
        var mg = sameDay ? (d?.caffeineMg ?? 0) : 0
        for p in pending where (p["d"] as? String) == iso {
            ml += (p["ml"] as? Double) ?? 0
            mg += (p["mg"] as? Double) ?? 0
        }
        drunkMl = ml
        caffeineMg = mg
        goalMl = max(1, sameDay ? (d?.goalMl ?? 2000) : (d?.baseMl ?? d?.goalMl ?? 2000))
    }

    var labels: WidgetSnapshot.DrinkLabels { d?.labels ?? WidgetSnapshot.DrinkLabels() }
    var oz: Bool { d?.oz == true }
    var glassMl: Double { d?.glassMl ?? 250 }
    var limitMg: Double { d?.limitMg ?? 400 }
    var quick: [WidgetSnapshot.Drink] { d?.quick ?? [] }
    var frac: Double { min(1, drunkMl / goalMl) }

    /// Millilitres as the app shows them: "1.4" (litres) or "47" (fl oz), with the unit when asked.
    func volume(_ ml: Double, unit: Bool = false) -> String {
        let f = NumberFormatter()
        f.numberStyle = .decimal
        f.maximumFractionDigits = oz ? 0 : 1
        f.minimumFractionDigits = 0
        let n = f.string(from: NSNumber(value: oz ? (ml / 29.5735).rounded() : (ml / 100).rounded() / 10)) ?? "0"
        return unit ? "\(n) \(labels.unit ?? (oz ? "fl oz" : "l"))" : n
    }

    /// How much should be in by now, the day spread from 8:00 to 22:00.
    var dueMl: Double {
        let c = Calendar.current.dateComponents([.hour, .minute], from: date)
        let h = Double(c.hour ?? 0) + Double(c.minute ?? 0) / 60
        let share = min(1, max(0, (h - DrinksModel.dayFrom) / (DrinksModel.dayUntil - DrinksModel.dayFrom)))
        return goalMl * share
    }

    /// The line under the water: the goal reached, on track, or how far behind the day's pace.
    var paceLine: String {
        if drunkMl >= goalMl { return labels.goalReached ?? "Goal reached" }
        let behind = dueMl - drunkMl
        // Half a glass is not worth saying.
        if behind < glassMl / 2 { return labels.onTrack ?? "On track" }
        return (labels.behind ?? "{0} behind").replacingOccurrences(of: "{0}", with: volume(behind, unit: true))
    }
    var behindPace: Bool { drunkMl < goalMl && dueMl - drunkMl >= glassMl / 2 }

    var caffeineLine: String { (labels.caffeine ?? "{0} mg caffeine").replacingOccurrences(of: "{0}", with: "\(Int(caffeineMg))") }
    /// Calm below three quarters of the limit, orange near it, red over it.
    var caffeineColor: Color {
        if caffeineMg > limitMg { return .red }
        if caffeineMg >= limitMg * 0.75 { return .orange }
        return .brown
    }
}

// MARK: - the views

@available(iOS 17.0, *)
struct WaterRing: View {
    let m: DrinksModel
    var size: CGFloat = 64

    var body: some View {
        ZStack {
            Circle().stroke(m.accent.opacity(0.22), lineWidth: size / 8)
            Circle().trim(from: 0, to: max(0.001, m.frac))
                .stroke(m.accent, style: StrokeStyle(lineWidth: size / 8, lineCap: .round))
                .rotationEffect(.degrees(-90))
            VStack(spacing: 0) {
                Image(systemName: "drop.fill").font(.system(size: size / 6, weight: .bold)).accentText(m.accent)
                Text(m.volume(m.drunkMl)).font(.system(size: size / 4.2, weight: .bold, design: .rounded)).monospacedDigit().minimumScaleFactor(0.6)
                Text("/ \(m.volume(m.goalMl, unit: true))").font(.system(size: size / 9, weight: .medium)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.6)
            }
            .padding(size / 7)
        }
        .frame(width: size, height: size)
    }
}

@available(iOS 17.0, *)
struct CaffeineBar: View {
    let m: DrinksModel

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 4) {
                Image(systemName: "cup.and.saucer.fill").font(.system(size: 10, weight: .bold)).foregroundStyle(m.caffeineColor)
                Text(m.caffeineLine).font(.caption2.weight(.semibold)).foregroundStyle(m.caffeineMg > m.limitMg ? .red : .secondary).lineLimit(1).minimumScaleFactor(0.7)
            }
            ProgressBar(value: m.caffeineMg / m.limitMg, accent: m.caffeineColor)
        }
    }
}

/// A round + button for a glass of water or one drink.
@available(iOS 17.0, *)
struct DrinkButton<I: AppIntent>: View {
    let intent: I
    let symbol: String
    let tint: Color
    var label: String? = nil

    var body: some View {
        Button(intent: intent) {
            HStack(spacing: 4) {
                Image(systemName: "plus").font(.system(size: 10, weight: .heavy))
                Image(systemName: symbol).font(.system(size: 13, weight: .semibold))
                if let label { Text(label).font(.caption2.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7) }
            }
            .padding(.horizontal, 9)
            .padding(.vertical, 7)
            .frame(maxWidth: label == nil ? nil : .infinity)
            .background(tint.opacity(0.18), in: Capsule())
            .foregroundStyle(tint)
        }
        .buttonStyle(.plain)
    }
}

@available(iOS 17.0, *)
struct DrinksSmallView: View {
    let m: DrinksModel

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .top) {
                WaterRing(m: m, size: 70)
                Spacer(minLength: 0)
                VStack(spacing: 6) {
                    DrinkButton(intent: AddWaterIntent(ml: m.glassMl), symbol: "drop.fill", tint: m.accent)
                    if let q = m.quick.first {
                        DrinkButton(intent: AddDrinkIntent(kind: q.kind, ml: q.ml, mg: q.mg), symbol: DrinksModel.symbols[q.kind] ?? "mug.fill", tint: .brown)
                    }
                }
            }
            Text(m.paceLine).font(.caption2.weight(.semibold)).foregroundStyle(m.behindPace ? Color.orange : .secondary).lineLimit(1).minimumScaleFactor(0.7)
            CaffeineBar(m: m)
        }
    }
}

@available(iOS 17.0, *)
struct DrinksMediumView: View {
    let m: DrinksModel

    var body: some View {
        HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Text(m.labels.water ?? "Water today").font(.caption2.weight(.semibold)).textCase(.uppercase).foregroundStyle(.secondary).lineLimit(1)
                WaterRing(m: m, size: 84)
                Text(m.paceLine).font(.caption2.weight(.semibold)).foregroundStyle(m.behindPace ? Color.orange : .secondary).lineLimit(1).minimumScaleFactor(0.7)
            }
            VStack(alignment: .leading, spacing: 7) {
                DrinkButton(intent: AddWaterIntent(ml: m.glassMl), symbol: "drop.fill", tint: m.accent, label: m.labels.glass ?? "Glass")
                ForEach(m.quick.prefix(2), id: \.kind) { q in
                    DrinkButton(intent: AddDrinkIntent(kind: q.kind, ml: q.ml, mg: q.mg), symbol: DrinksModel.symbols[q.kind] ?? "mug.fill", tint: .brown, label: q.name)
                }
                Spacer(minLength: 0)
                CaffeineBar(m: m)
            }
        }
    }
}

/// The Lock Screen's round one: the water as a gauge.
@available(iOS 17.0, *)
struct DrinksCircleView: View {
    let m: DrinksModel

    var body: some View {
        Gauge(value: m.frac) {
            Image(systemName: "drop.fill")
        } currentValueLabel: {
            Text(m.volume(m.drunkMl)).monospacedDigit()
        }
        .gaugeStyle(.accessoryCircularCapacity)
        .widgetAccentable()
    }
}

/// The Lock Screen's wide one: water, the pace and the caffeine in three lines.
@available(iOS 17.0, *)
struct DrinksRectView: View {
    let m: DrinksModel

    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            Label("\(m.volume(m.drunkMl)) / \(m.volume(m.goalMl, unit: true))", systemImage: "drop.fill")
                .font(.headline).widgetAccentable().lineLimit(1).minimumScaleFactor(0.7)
            Text(m.paceLine).font(.caption).lineLimit(1)
            Text(m.caffeineLine).font(.caption).foregroundStyle(.secondary).lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Placeholder before the app wrote anything.
@available(iOS 17.0, *)
struct DrinksEmpty: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Image(systemName: "drop.fill").font(.title3).foregroundStyle(.secondary)
            Text("Open gmygym once to see your water here.").font(.caption).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

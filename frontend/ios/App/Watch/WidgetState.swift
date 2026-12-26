import Foundation
import SwiftUI

/*
 * What the watch app shows, for its complications and the Smart Stack widget (ios/App/Watch/
 * Widgets): written by the app whenever it changes, read by the widget through the App Group.
 * Compiled into both. Plain text and numbers, no media.
 *
 *   rest   the rest running, until restEndsAt
 *   set    the set up next: exercise and weight × reps
 *   today  no workout running, today's planned one ready to start
 *   idle   nothing to show but the app
 */
struct WidgetState: Codable, Equatable {
    var mode: String
    var title: String
    var detail: String
    var restEndsAt: Date?
    /// Work sets done and in all, today's session (the complications' ring).
    var done: Int = 0
    var total: Int = 0
    /// "2/4": the set up next, of its exercise's work sets.
    var setLabel: String = ""
    var updatedAt: Date = .distantPast
    /// The app's language (the phone's), so the complications speak it too.
    var lang: String?

    static let idle = WidgetState(mode: "idle", title: "gmygym", detail: "", restEndsAt: nil)
    static let groupId = "group.com.serviggo.gmygym"
    private static let key = "widgetState"

    static func == (a: WidgetState, b: WidgetState) -> Bool {
        a.mode == b.mode && a.title == b.title && a.detail == b.detail && a.restEndsAt == b.restEndsAt
            && a.done == b.done && a.total == b.total && a.setLabel == b.setLabel && a.lang == b.lang
    }

    /// The state as written, unless it is about a session the watch app has not touched for 45
    /// minutes (it was closed, or the workout runs on the phone alone): then nothing to show, and
    /// the iPhone's Live Activity has the Smart Stack to itself instead of two cards saying the same.
    static func read() -> WidgetState {
        guard let d = UserDefaults(suiteName: groupId)?.data(forKey: key),
              let s = try? JSONDecoder().decode(WidgetState.self, from: d) else { return .idle }
        if (s.mode == "set" || s.mode == "rest") && Date().timeIntervalSince(s.updatedAt) > 45 * 60 { return .idle }
        return s
    }

    func write() {
        var s = self
        s.updatedAt = Date()
        if let d = try? JSONEncoder().encode(s) { UserDefaults(suiteName: WidgetState.groupId)?.set(d, forKey: WidgetState.key) }
    }
}

extension WidgetState {
    /// The locale for the widget's words: the app's language where this bundle has it, else English
    /// (a phone in English never gets a German complication from a watch set to German).
    var locale: Locale {
        guard let l = lang else { return .current }
        if l == "en" { return Locale(identifier: "en") }
        let name = ["pt": "pt-PT", "zh": "zh-Hans", "zh-TW": "zh-Hant"][l] ?? l
        return Locale(identifier: Bundle.main.path(forResource: name, ofType: "lproj") != nil ? name : "en")
    }
}

/// gmygym's mark, the app icon's kettlebell (brand/logo/app-icon.svg): the handle's arch,
/// "M31 45C25 33 26 19 42 19H54C70 19 71 33 65 45" at stroke 10.5, over the round bell (centre 48,61,
/// radius 26), drawn as one shape so it takes the watch face's tint and stays sharp at every size.
/// (The name stays from openGym, whose barbell this was.)
struct GmyGymLogo: Shape {
    func path(in rect: CGRect) -> Path {
        // The icon's own coordinates (96 × 96); the kettlebell spans x 20…76, y 14…87.
        let minX: CGFloat = 20, minY: CGFloat = 14, w: CGFloat = 56, h: CGFloat = 73
        let s = min(rect.width / w, rect.height / h)
        let ox = rect.midX - w * s / 2, oy = rect.midY - h * s / 2
        let at = { (x: CGFloat, y: CGFloat) in CGPoint(x: ox + (x - minX) * s, y: oy + (y - minY) * s) }
        let handle = CGMutablePath()
        handle.move(to: at(31, 45))
        handle.addCurve(to: at(42, 19), control1: at(25, 33), control2: at(26, 19))
        handle.addLine(to: at(54, 19))
        handle.addCurve(to: at(65, 45), control1: at(70, 19), control2: at(71, 33))
        let arch = handle.copy(strokingWithWidth: 10.5 * s, lineCap: .round, lineJoin: .round, miterLimit: 10)
        let bell = CGPath(ellipseIn: CGRect(origin: at(22, 35), size: CGSize(width: 52 * s, height: 52 * s)), transform: nil)
        return Path(arch.union(bell))
    }
}


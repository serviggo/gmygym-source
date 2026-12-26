import Capacitor
import Foundation
import WidgetKit

/**
 * Hands the Home Screen and Lock Screen widgets what they show (lib/widgets.js builds it): a small
 * JSON file in the App Group, which the widget extension reads (GmyGymWidgets), and a nudge to
 * WidgetKit to draw them again. The page only writes when something the widgets show changed.
 * The water and caffeine widget's taps wait in the App Group (DrinkWidget.swift DrinkPending):
 * `pending` hands them to the page (lib/widgets.js), `clear` forgets the ones it brought in.
 */
@objc(WidgetBridgePlugin)
public class WidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WidgetBridgePlugin"
    public let jsName = "WidgetBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pending", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise),
    ]

    static let fileName = "widget.json"

    @objc func write(_ call: CAPPluginCall) {
        guard let json = call.getString("json"), let data = json.data(using: .utf8) else {
            call.reject("json is required")
            return
        }
        guard let dir = GmyGymGroup.container else {
            call.reject("no App Group")
            return
        }
        do {
            try data.write(to: dir.appendingPathComponent(WidgetBridgePlugin.fileName), options: .atomic)
            WidgetCenter.shared.reloadAllTimelines()
            call.resolve()
        } catch {
            call.reject("could not write the widget data")
        }
    }

    @objc func pending(_ call: CAPPluginCall) {
        call.resolve(["items": DrinkPending.all()])
    }

    @objc func clear(_ call: CAPPluginCall) {
        let ids = (call.getArray("ids") as? [String]) ?? []
        DrinkPending.remove(ids: Set(ids))
        WidgetCenter.shared.reloadTimelines(ofKind: "GymDrinks")
        call.resolve()
    }
}

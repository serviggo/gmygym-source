import Capacitor
import UIKit

/**
 * iPhone Duo, the foldable iPhone (iOS 27.1): tells the page how far the phone is open and where the fold and the
 * cameras are, so the web app can lay itself out as a book when open, keep buttons off the fold when half open, and
 * switch a workout to stand mode when the phone stands half open (lib/duo.js).
 *
 * WebKit's own Device Posture and Viewport Segments APIs are only a feature-flag preview in Safari 27.1 and are not on
 * in an app's web view (checked in the Duo simulator, scripts/ios/duo-scenes/probe.js), so this plugin is the source.
 *
 *  - The hinge: UIHingeInteraction on the web view. A phone without a hinge never reports one: `duo` stays false.
 *  - The fold: the web view's reserved regions of kind `division` (active only while partly open: keep controls off
 *    it, scrolling content may cross it). The cameras: kind `occlusion`. Frames are in the web view's points, which
 *    are the page's CSS pixels.
 *
 * Usage from JS:
 *   const Duo = registerPlugin('Duo')
 *   await Duo.get()                         // { duo, status, angle, width, height, folds: [...], cameras: [...] }
 *   Duo.addListener('change', state => ...) // on every hinge or layout change that alters the state
 */
@objc(DuoPlugin)
public class DuoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DuoPlugin"
    public let jsName = "Duo"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
    ]

    /// MainViewController calls this after every layout pass (the regions move with the window).
    static let layoutNotification = Notification.Name("GmygymDuoLayout")

    private var hingeStatus = 0          // UIHinge.Status raw value; 0 also while no hinge has reported
    private var hingeAngle: Double = 0   // degrees
    private var hasHinge = false
    private var last: [String: Any] = [:]
    private var interaction: AnyObject?  // the UIHingeInteraction, kept alive

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(layoutChanged), name: DuoPlugin.layoutNotification, object: nil)
        DispatchQueue.main.async { [weak self] in self?.attach() }
    }

    private func attach() {
        guard #available(iOS 27.1, *), let web = bridge?.webView else { return }
        let hinge = UIHingeInteraction { [weak self] _, update in
            guard let self = self else { return }
            if let h = update.hinge {
                self.hasHinge = true
                self.hingeStatus = h.status.rawValue
                // UIHinge.angle: the opening angle. Read as radians when it fits a half turn, degrees otherwise, so a
                // change of unit in a later SDK cannot make every pose wrong.
                let a = Double(h.angle)
                self.hingeAngle = a <= Double.pi * 1.05 ? a * 180 / Double.pi : a
            } else {
                self.hasHinge = false
            }
            self.report()
        }
        web.addInteraction(hinge)
        interaction = hinge
        report()
    }

    @objc private func layoutChanged() {
        DispatchQueue.main.async { [weak self] in self?.report() }
    }

    private func state() -> [String: Any] {
        guard let web = bridge?.webView else { return ["duo": false] }
        var folds: [[String: Any]] = []
        var cameras: [[String: Any]] = []
        if #available(iOS 27.1, *) {
            let rect = { (r: CGRect, active: Bool) -> [String: Any] in
                ["x": Double(r.minX).rounded(), "y": Double(r.minY).rounded(), "w": Double(r.width).rounded(), "h": Double(r.height).rounded(), "active": active]
            }
            folds = web.reservedRegions(kind: .division, options: .includeInactive).map { rect($0.frame, $0.isActive) }
            cameras = web.reservedRegions(kind: .occlusion).filter { $0.isActive }.map { rect($0.frame, true) }
        }
        let status = ["unknown", "closed", "partial", "open"][max(0, min(3, hingeStatus))]
        return [
            "duo": hasHinge,
            "status": status,
            "angle": hingeAngle.rounded(),
            "width": Double(web.bounds.width).rounded(),
            "height": Double(web.bounds.height).rounded(),
            "folds": folds,
            "cameras": cameras,
        ]
    }

    private func report() {
        let now = state()
        if NSDictionary(dictionary: now).isEqual(to: last) { return }
        last = now
        notifyListeners("change", data: now, retainUntilConsumed: true)
    }

    @objc func get(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { call.resolve(["duo": false]); return }
            call.resolve(self.state())
        }
    }
}

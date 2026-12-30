import Capacitor
import UIKit
import UserNotifications
import WebKit

/**
 * The app's own bridge view controller (Main.storyboard). Since Capacitor 6 the bridge only loads
 * the plugins that come from npm packages (packageClassList in capacitor.config.json); plugins
 * that live in the app itself are registered here, or the page finds none of them.
 */
class MainViewController: CAPBridgeViewController {
    /// The downloaded animation packs, read through Background Assets (AnimationPacksPlugin.swift).
    private let packFiles = AnimationPackSchemeHandler()

    override open func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)
        config.setURLSchemeHandler(packFiles, forURLScheme: AnimationPackSchemeHandler.scheme)
        return config
    }

    /// The iPhone Duo's fold and camera regions move with every layout pass (folding, rotating): DuoPlugin re-reads them.
    override open func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        NotificationCenter.default.post(name: DuoPlugin.layoutNotification, object: nil)
    }

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(PrintPlugin())
        bridge?.registerPluginInstance(RestAlertPlugin())
        bridge?.registerPluginInstance(DeviceAuthPlugin())
        bridge?.registerPluginInstance(AnimationPacksPlugin())
        bridge?.registerPluginInstance(NudgeCheckPlugin())
        bridge?.registerPluginInstance(GymReminderPlugin())
        bridge?.registerPluginInstance(GymMapPickerPlugin())
        bridge?.registerPluginInstance(WatchBridgePlugin())
        bridge?.registerPluginInstance(AppleHealthPlugin())
        bridge?.registerPluginInstance(PhoneWorkoutPlugin())
        bridge?.registerPluginInstance(WidgetBridgePlugin())
        bridge?.registerPluginInstance(LiveActivityPlugin())
        bridge?.registerPluginInstance(AppIconPlugin())
        bridge?.registerPluginInstance(NfcTagsPlugin())
        bridge?.registerPluginInstance(VoiceBridgePlugin())
        bridge?.registerPluginInstance(WebSignInPlugin())
        bridge?.registerPluginInstance(MicrosoftSignInPlugin())
        bridge?.registerPluginInstance(AppleSignInPlugin())
        bridge?.registerPluginInstance(PurchasesPlugin())
        bridge?.registerPluginInstance(DuoPlugin())
        WidgetPreview.runIfAsked()
        #if targetEnvironment(simulator)
        PressScript.runIfAsked(on: self)
        #endif
        // After loadView has finished: the view is the web view only once it has.
        if ProcessInfo.processInfo.arguments.contains(MainViewController.pendingProbeArgument) {
            DispatchQueue.main.async { [weak self] in self?.showPendingProbe() }
        }
    }

    /**
     * For the UI tests only (ios/App/AppUITests): launched with this argument, the app shows the
     * ids of the local notifications iOS holds for it, as a tiny label a test can read. A UI test
     * runs in its own process and cannot ask UNUserNotificationCenter about another app, and this
     * is what iOS really has pending, not what the page meant to schedule. Never shown otherwise:
     * nothing but XCUIApplication.launchArguments passes the argument.
     */
    static let pendingProbeArgument = "-GmyGymUITestPending"

    private func showPendingProbe() {
        // On the window, not inside the web view: what a WKWebView holds is its page as far as
        // accessibility goes, and a label among its subviews may never reach the test.
        guard let host = view.window else {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in self?.showPendingProbe() }
            return
        }
        let label = UILabel()
        label.accessibilityIdentifier = "og-pending-notifications"
        label.font = .systemFont(ofSize: 8)
        label.textColor = .systemGray
        label.numberOfLines = 1
        label.isUserInteractionEnabled = false
        label.text = "pending:"
        label.translatesAutoresizingMaskIntoConstraints = false
        host.addSubview(label)
        NSLayoutConstraint.activate([
            label.leadingAnchor.constraint(equalTo: host.leadingAnchor, constant: 2),
            label.bottomAnchor.constraint(equalTo: host.bottomAnchor, constant: -2),
        ])
        Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak label] _ in
            UNUserNotificationCenter.current().getPendingNotificationRequests { requests in
                let ids = requests.map { $0.identifier }.sorted().joined(separator: ",")
                DispatchQueue.main.async {
                    guard let label = label else { return }
                    label.text = "pending:" + ids
                    label.accessibilityLabel = "pending:" + ids
                    label.superview?.bringSubviewToFront(label)
                }
            }
        }
    }
}

#if targetEnvironment(simulator)
/**
 * Simulator builds only, for the press screenshots (scripts/ios/mac-press-shots.sh): started with
 * -GmygymPressScript <name>, the app runs Documents/press/<name>.js in its page a moment after
 * it has loaded and drawn, so a script can put example data in and open the screen to photograph (a
 * simulator cannot be tapped from a script without Xcode's UI tests). Compiled out of every build
 * for a real device, and nothing but that script passes the argument.
 */
enum PressScript {
    static let argument = "-GmygymPressScript"

    static func runIfAsked(on host: CAPBridgeViewController) {
        let args = ProcessInfo.processInfo.arguments
        guard let i = args.firstIndex(of: argument), i + 1 < args.count else { return }
        let name = args[i + 1].filter { $0.isLetter || $0.isNumber || $0 == "-" || $0 == "_" }
        let file = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("press").appendingPathComponent(name + ".js")
        guard let js = try? String(contentsOf: file, encoding: .utf8) else { return }
        attempt(js, on: host, left: 120)
    }

    /// Once the page has loaded and drawn something (asked twice a second, for a minute at most).
    private static func attempt(_ js: String, on host: CAPBridgeViewController?, left: Int) {
        guard left > 0, let host = host else { return }
        let again = { DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak host] in attempt(js, on: host, left: left - 1) } }
        guard let web = host.bridge?.webView else { again(); return }
        let ready = "document.readyState === 'complete' && location.protocol !== 'about:' && !!document.getElementById('root') && document.getElementById('root').children.length > 0"
        web.evaluateJavaScript(ready) { answer, _ in
            guard (answer as? Bool) == true else { again(); return }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) { web.evaluateJavaScript(js, completionHandler: nil) }
        }
    }
}
#endif


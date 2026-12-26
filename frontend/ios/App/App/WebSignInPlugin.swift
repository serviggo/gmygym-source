import Foundation
import Capacitor
import AuthenticationServices

/**
 * Signing in to the app's server through a web page (lib/app-signin.js): Google refuses its sign-in
 * page inside a web view, so the page opens in Apple's own sign-in browser (ASWebAuthenticationSession),
 * which Google accepts. The server sends the browser back to `<scheme>://auth?...` when it is done,
 * and the session hands that address back here instead of opening it.
 *
 * Usage from JS:
 *   const WebSignIn = registerPlugin('WebSignIn');
 *   const { url } = await WebSignIn.start({ url: 'https://…/api/login/google?app=…', scheme: 'gmygym' });
 *   // rejects with the code 'cancelled' (closed by the person) or 'failed'
 */
@objc(WebSignInPlugin)
public class WebSignInPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "WebSignInPlugin"
    public let jsName = "WebSignIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
    ]

    /// Held while the sheet is up: the session ends as soon as nothing keeps it.
    private var session: ASWebAuthenticationSession?

    @objc func start(_ call: CAPPluginCall) {
        guard let raw = call.getString("url"), let url = URL(string: raw), url.scheme == "https",
              let scheme = call.getString("scheme"), !scheme.isEmpty else {
            call.reject("an https url and a scheme are needed", "failed")
            return
        }
        DispatchQueue.main.async {
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { [weak self] back, error in
                self?.session = nil
                if let back = back {
                    call.resolve(["url": back.absoluteString])
                } else if let e = error as? ASWebAuthenticationSessionError, e.code == .canceledLogin {
                    call.reject("cancelled", "cancelled")
                } else {
                    call.reject(error?.localizedDescription ?? "failed", "failed")
                }
            }
            session.presentationContextProvider = self
            // Shares Safari's cookies, so a Google account already signed in there is offered at once.
            session.prefersEphemeralWebBrowserSession = false
            self.session = session
            if !session.start() {
                self.session = nil
                call.reject("could not open the sign-in page", "failed")
            }
        }
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }
}

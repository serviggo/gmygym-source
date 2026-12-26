import Foundation
import Capacitor
import AuthenticationServices
import CryptoKit

/**
 * Sign in with Apple (App Store guideline 4.8: an app that offers another company's sign-in offers
 * Apple's too). Apple's own sheet asks for the name and the email; the page sends the identity
 * token to the server (POST /api/login/apple/mobile), which checks it against Apple's published
 * keys, the app's bundle id and the nonce, and answers with the usual sign-in.
 *
 * The nonce: a fresh random one per sign-in, whose SHA-256 (hex) Apple writes into the token. The
 * raw one goes to the server with the token, so a token caught elsewhere cannot be replayed here.
 * Apple gives the name only the first time someone signs in to the app, so it travels along too.
 *
 * Needs the "Sign In with Apple" capability on the App ID (com.apple.developer.applesignin in
 * App.entitlements). A personal team cannot sign it (scripts/ios/mac-build-device.sh takes it out
 * there), and then this rejects with 'failed'.
 *
 * Usage from JS:
 *   const AppleSignIn = registerPlugin('AppleSignIn');
 *   const { identityToken, nonce, givenName, familyName, email } = await AppleSignIn.signIn();
 *   // rejects with the code 'cancelled' (closed by the person) or 'failed'
 */
@objc(AppleSignInPlugin)
public class AppleSignInPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "AppleSignInPlugin"
    public let jsName = "AppleSignIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
    ]

    /// The sign-in in progress: its call, its raw nonce, and the controller (kept alive while Apple's sheet is up).
    private var pending: (call: CAPPluginCall, nonce: String, controller: ASAuthorizationController)?

    @objc func signIn(_ call: CAPPluginCall) {
        guard let nonce = Self.randomNonce() else {
            call.reject("could not make a nonce", "failed")
            return
        }
        DispatchQueue.main.async {
            // One at a time: an earlier one still waiting is over.
            if let old = self.pending { self.pending = nil; old.call.reject("cancelled", "cancelled") }
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.fullName, .email]
            request.nonce = Self.sha256Hex(nonce)
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            self.pending = (call, nonce, controller)
            controller.performRequests()
        }
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let pending, pending.controller === controller else { return }
        self.pending = nil
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let data = credential.identityToken, let token = String(data: data, encoding: .utf8), !token.isEmpty else {
            pending.call.reject("Apple sent no identity token", "failed")
            return
        }
        var out: [String: Any] = ["identityToken": token, "nonce": pending.nonce]
        if let v = credential.fullName?.givenName, !v.isEmpty { out["givenName"] = v }
        if let v = credential.fullName?.familyName, !v.isEmpty { out["familyName"] = v }
        if let v = credential.email, !v.isEmpty { out["email"] = v }
        pending.call.resolve(out)
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        guard let pending, pending.controller === controller else { return }
        self.pending = nil
        if let e = error as? ASAuthorizationError, e.code == .canceled {
            pending.call.reject("cancelled", "cancelled")
        } else {
            pending.call.reject(error.localizedDescription, "failed")
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    /// 32 random bytes, base64url without padding (43 characters).
    static func randomNonce() -> String? {
        var bytes = [UInt8](repeating: 0, count: 32)
        guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else { return nil }
        return Data(bytes).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }

    /// What Apple writes into the token's `nonce` claim: the SHA-256 of the raw nonce, in lowercase hex.
    static func sha256Hex(_ text: String) -> String {
        SHA256.hash(data: Data(text.utf8)).map { String(format: "%02x", $0) }.joined()
    }
}

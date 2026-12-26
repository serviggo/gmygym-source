import Foundation
import Capacitor
import MSAL

/**
 * Sign in with Microsoft (personal accounts only) through MSAL for iOS. The app needs nothing but
 * Microsoft's ID token: the page sends it to the server (POST /api/login/microsoft/mobile), which
 * checks it against Microsoft's published keys and answers with the usual sign-in. No Microsoft
 * token is kept here afterwards: the account MSAL cached is removed as soon as the token is read.
 *
 * The client id is MSALClientID in Info.plist; the redirect address registered in Azure is
 * msauth.<bundle id>://auth, whose scheme is in CFBundleURLTypes. SceneDelegate hands replies
 * that come back through that scheme to `handle(_:sourceApplication:)`.
 *
 * Usage from JS:
 *   const MicrosoftSignIn = registerPlugin('MicrosoftSignIn');
 *   const { idToken } = await MicrosoftSignIn.signIn();
 *   // rejects with the code 'cancelled' (closed by the person) or 'failed'
 */
@objc(MicrosoftSignInPlugin)
public class MicrosoftSignInPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MicrosoftSignInPlugin"
    public let jsName = "MicrosoftSignIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
    ]

    /// Personal Microsoft accounts only.
    static let authority = "https://login.microsoftonline.com/consumers"

    private var application: MSALPublicClientApplication?

    private func client() throws -> MSALPublicClientApplication {
        if let application { return application }
        guard let clientId = Bundle.main.object(forInfoDictionaryKey: "MSALClientID") as? String, !clientId.isEmpty,
              let bundleId = Bundle.main.bundleIdentifier,
              let url = URL(string: Self.authority) else {
            throw NSError(domain: "MicrosoftSignIn", code: 1, userInfo: [NSLocalizedDescriptionKey: "Microsoft sign-in is not set up in this build"])
        }
        let config = MSALPublicClientApplicationConfig(
            clientId: clientId,
            redirectUri: "msauth.\(bundleId)://auth",
            authority: try MSALAADAuthority(url: url)
        )
        // The app's own keychain group, so no Keychain Sharing entitlement (com.microsoft.adalcache)
        // is needed: a personal team could not sign one.
        config.cacheConfig.keychainSharingGroup = bundleId
        // Never through Microsoft Authenticator or a company's sign-in extension: those list the work
        // accounts on the phone, which cannot sign in here (personal accounts only). Microsoft's page
        // opens in a browser sheet instead, with Safari's personal sign-ins.
        MSALGlobalConfig.brokerAvailability = MSALBrokeredAvailability.none
        let made = try MSALPublicClientApplication(configuration: config)
        application = made
        return made
    }

    @objc func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let application: MSALPublicClientApplication
            do { application = try self.client() } catch {
                call.reject(error.localizedDescription, "failed")
                return
            }
            guard let presenter = self.topViewController() else {
                call.reject("nothing to show the sign-in on", "failed")
                return
            }
            // OpenID Connect only (MSAL adds openid, profile and offline_access itself): no Microsoft
            // Graph access is asked for.
            let webview = MSALWebviewParameters(authPresentationViewController: presenter)
            webview.webviewType = .authenticationSession
            let parameters = MSALInteractiveTokenParameters(scopes: ["email"], webviewParameters: webview)
            parameters.promptType = .selectAccount
            application.acquireToken(with: parameters) { result, error in
                if let result {
                    let token = result.idToken
                    // Only the sign-in matters: forget the account and its tokens again.
                    try? application.remove(result.account)
                    if let token, !token.isEmpty {
                        call.resolve(["idToken": token])
                    } else {
                        call.reject("Microsoft sent no ID token", "failed")
                    }
                    return
                }
                let e = (error ?? NSError(domain: MSALErrorDomain, code: MSALError.internal.rawValue)) as NSError
                if e.domain == MSALErrorDomain && e.code == MSALError.userCanceled.rawValue {
                    call.reject("cancelled", "cancelled")
                } else {
                    call.reject((e.userInfo[MSALErrorDescriptionKey] as? String) ?? e.localizedDescription, "failed")
                }
            }
        }
    }

    /// The bridge's view controller, or whatever it is presenting: MSAL presents its sheet on it.
    private func topViewController() -> UIViewController? {
        var top = bridge?.viewController
        while let presented = top?.presentedViewController { top = presented }
        return top
    }

    /// A reply that comes back through the msauth scheme (the Microsoft Authenticator app, when
    /// MSAL used it). Returns whether it was MSAL's.
    @discardableResult
    static func handle(_ url: URL, sourceApplication: String?) -> Bool {
        guard url.scheme?.hasPrefix("msauth") == true else { return false }
        return MSALPublicClientApplication.handleMSALResponse(url, sourceApplication: sourceApplication)
    }
}

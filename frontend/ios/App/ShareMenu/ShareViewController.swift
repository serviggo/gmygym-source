// "gmygym" in the share sheet: a restaurant menu link from Safari, a chat or the camera's QR
// result goes to the app's "Eating out?" (frontend components/MenuPicks.jsx) as
// opengym://menu?url=<link> (frontend lib/menu-link.js). Only web links; nothing is kept here.
// The link is also put on the clipboard, so if the system does not open the app, its Paste
// button still has it.
import UIKit
import UniformTypeIdentifiers

@objc(ShareViewController)
final class ShareViewController: UIViewController {
  override func viewDidAppear(_ animated: Bool) {
    super.viewDidAppear(animated)
    Task { @MainActor in
      let link = await sharedLink()
      if let link, var parts = URLComponents(string: "opengym://menu") {
        UIPasteboard.general.string = link.absoluteString
        parts.queryItems = [URLQueryItem(name: "url", value: link.absoluteString)]
        if let target = parts.url { openApp(target) }
      }
      extensionContext?.completeRequest(returningItems: nil)
    }
  }

  /// The first web link shared: an address, or one inside shared text (a chat message).
  private func sharedLink() async -> URL? {
    let items = (extensionContext?.inputItems as? [NSExtensionItem]) ?? []
    for provider in items.flatMap({ $0.attachments ?? [] }) {
      if provider.hasItemConformingToTypeIdentifier(UTType.url.identifier),
         let url = try? await provider.loadItem(forTypeIdentifier: UTType.url.identifier) as? URL,
         ["http", "https"].contains(url.scheme?.lowercased() ?? "") { return url }
      if provider.hasItemConformingToTypeIdentifier(UTType.plainText.identifier),
         let text = try? await provider.loadItem(forTypeIdentifier: UTType.plainText.identifier) as? String,
         let url = firstLink(in: text) { return url }
    }
    return nil
  }

  private func firstLink(in text: String) -> URL? {
    guard let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue) else { return nil }
    let range = NSRange(text.startIndex..., in: text)
    return detector.matches(in: text, range: range).compactMap(\.url).first { ["http", "https"].contains($0.scheme?.lowercased() ?? "") }
  }

  /// Opens the app through the responder chain: a share extension gets no direct way to open its
  /// app, and UIApplication's open is off limits to extension code, so it is asked by selector.
  private func openApp(_ url: URL) {
    let open = NSSelectorFromString("openURL:options:completionHandler:")
    var responder: UIResponder? = self
    while let current = responder {
      if current is UIApplication, current.responds(to: open) {
        _ = current.perform(open, with: url, with: NSDictionary())
        return
      }
      responder = current.next
    }
  }
}

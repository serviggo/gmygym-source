import Foundation
import Capacitor
import StoreKit
import UIKit

/**
 * Pro through the App Store (StoreKit 2, lib/store-purchases.js). The page shows the products, starts the purchase and
 * sends the signed transaction to the server (POST /api/billing/apple/verify), which checks Apple's signature itself;
 * nothing is unlocked here. `finish` is called only after the server has it, so StoreKit hands an unsent purchase over
 * again at the next start. `token` (a UUID the server made for the account) travels in the transaction and ties it to
 * the account.
 *
 * Usage from JS:
 *   const Purchases = registerPlugin('Purchases');
 *   await Purchases.products({ ids });          // { products: [{ id, price, trialDays }] }, price in the person's own currency
 *   await Purchases.purchase({ id, token });    // { state: 'bought', transaction, transactionId } | { state: 'cancelled' | 'pending' }
 *   await Purchases.unfinished();               // { transactions: [{ transaction, transactionId }] }
 *   await Purchases.restore();                  // the same, for what this Apple account has now (may ask to sign in)
 *   await Purchases.finish({ id: transactionId });
 *   await Purchases.manage();                   // Apple's sheet to change or cancel
 *   Purchases.addListener('transaction', …)     // a renewal, or a purchase a parent agreed to: ask unfinished()
 */
@objc(PurchasesPlugin)
public class PurchasesPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PurchasesPlugin"
    public let jsName = "Purchases"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unfinished", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "manage", returnType: CAPPluginReturnPromise),
    ]

    private var updates: Task<Void, Never>?

    override public func load() {
        updates = Task { [weak self] in
            for await _ in StoreKit.Transaction.updates {
                self?.notifyListeners("transaction", data: [:])
            }
        }
    }

    deinit { updates?.cancel() }

    @objc func products(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            do {
                var out: [[String: Any]] = []
                for product in try await Product.products(for: ids) {
                    var item: [String: Any] = ["id": product.id, "price": product.displayPrice]
                    if let sub = product.subscription, let offer = sub.introductoryOffer, offer.paymentMode == .freeTrial,
                       await sub.isEligibleForIntroOffer {
                        item["trialDays"] = Self.days(offer.period) * offer.periodCount
                    }
                    out.append(item)
                }
                call.resolve(["products": out])
            } catch {
                call.reject(error.localizedDescription, "failed")
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let token = UUID(uuidString: call.getString("token") ?? "") else {
            call.reject("id and token are required", "failed")
            return
        }
        Task { @MainActor in
            do {
                guard let product = try await Product.products(for: [id]).first else {
                    call.reject("no such product", "failed")
                    return
                }
                switch try await product.purchase(options: [.appAccountToken(token)]) {
                case .success(let result):
                    var out = Self.item(result)
                    out["state"] = "bought"
                    call.resolve(out)
                case .pending:
                    call.resolve(["state": "pending"])
                case .userCancelled:
                    call.resolve(["state": "cancelled"])
                @unknown default:
                    call.reject("unknown answer from the App Store", "failed")
                }
            } catch StoreKitError.userCancelled {
                call.resolve(["state": "cancelled"])
            } catch {
                call.reject(error.localizedDescription, "failed")
            }
        }
    }

    @objc func unfinished(_ call: CAPPluginCall) {
        Task {
            var out: [[String: Any]] = []
            for await result in StoreKit.Transaction.unfinished { out.append(Self.item(result)) }
            call.resolve(["transactions": out])
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            // Closing Apple's sign-in is not an error: what the phone already knows is still handed over.
            try? await AppStore.sync()
            var out: [[String: Any]] = []
            for await result in StoreKit.Transaction.currentEntitlements { out.append(Self.item(result)) }
            call.resolve(["transactions": out])
        }
    }

    @objc func finish(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        Task {
            for await result in StoreKit.Transaction.unfinished where String(result.unsafePayloadValue.id) == id {
                await result.unsafePayloadValue.finish()
                break
            }
            call.resolve()
        }
    }

    @objc func manage(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard let scene = self.bridge?.viewController?.view.window?.windowScene else {
                call.reject("no window", "failed")
                return
            }
            do {
                try await AppStore.showManageSubscriptions(in: scene)
                call.resolve()
            } catch {
                call.reject(error.localizedDescription, "failed")
            }
        }
    }

    /// The server checks the signature, so an unverified result is passed on too, and refused there.
    private static func item(_ result: VerificationResult<StoreKit.Transaction>) -> [String: Any] {
        ["transaction": result.jwsRepresentation, "transactionId": String(result.unsafePayloadValue.id)]
    }

    private static func days(_ period: Product.SubscriptionPeriod) -> Int {
        switch period.unit {
        case .day: return period.value
        case .week: return period.value * 7
        case .month: return period.value * 30
        case .year: return period.value * 365
        @unknown default: return 0
        }
    }
}

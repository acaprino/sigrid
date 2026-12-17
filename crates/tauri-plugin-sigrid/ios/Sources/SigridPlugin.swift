// The iOS side of `tauri-plugin-sigrid`. The webview fills `env(safe-area-inset-*)` itself there, so the plugin owns
// less than on Android:
// - the page does not rubber-band as a whole (its own scrolling parts still do, as a list of the system does), is not
//   pushed under the bars a second time, and a long press on a link opens no web preview;
// - the system bars take the scheme of the page, and the ground behind the page its colour;
// - the first frame: the launch screen stays over the page until the page says it has painted;
// - the share sheet, files included, as a popover on an iPad.
import SwiftRs
import Tauri
import UIKit
import WebKit

/// `plugins.sigrid` of `tauri.conf.json`, which the Rust side has already checked.
struct SigridConfig: Decodable {
  let holdFirstFrame: Bool?
  let holdTimeoutMs: Double?
}

struct SystemBarsArgs: Decodable {
  let theme: String
  let background: String?
}

struct ShareArgs: Decodable {
  let text: String?
  let title: String?
  let url: String?
  let files: [String]?
}

struct InsetsAnswer: Encodable {
  let top: Double
  let right: Double
  let bottom: Double
  let left: Double
  let keyboard: Double
}

struct AccentAnswer: Encodable {
  let value: String?
}

/// The shared words, with the title as the subject where the chosen app has one (a mail).
final class SharedText: NSObject, UIActivityItemSource {
  private let text: String
  private let subject: String?

  init(text: String, subject: String?) {
    self.text = text
    self.subject = subject
  }

  func activityViewControllerPlaceholderItem(_ activityViewController: UIActivityViewController) -> Any {
    return text
  }

  func activityViewController(
    _ activityViewController: UIActivityViewController, itemForActivityType activityType: UIActivity.ActivityType?
  ) -> Any? {
    return text
  }

  func activityViewController(
    _ activityViewController: UIActivityViewController, subjectForActivityType activityType: UIActivity.ActivityType?
  ) -> String {
    return subject ?? ""
  }
}

class SigridPlugin: Plugin {
  private weak var webview: WKWebView?
  private var cover: UIView?
  private var keyboard: CGFloat = 0
  private var asked: UIUserInterfaceStyle?

  public override func load(webview: WKWebView) {
    self.webview = webview
    webview.scrollView.bounces = false
    webview.scrollView.contentInsetAdjustmentBehavior = .never
    webview.allowsLinkPreview = false
    let center = NotificationCenter.default
    center.addObserver(self, selector: #selector(keyboardChanged(_:)), name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
    center.addObserver(self, selector: #selector(keyboardHidden(_:)), name: UIResponder.keyboardWillHideNotification, object: nil)
    center.addObserver(self, selector: #selector(becameActive(_:)), name: UIApplication.didBecomeActiveNotification, object: nil)
    // No `plugins.sigrid` is a configuration of `null`, which does not decode: the defaults.
    let config = try? parseConfig(SigridConfig.self)
    if config?.holdFirstFrame == true {
      holdFirstFrame(over: webview, for: (config?.holdTimeoutMs ?? 3000) / 1000)
    }
  }

  @objc private func keyboardChanged(_ notification: Notification) {
    guard let frame = notification.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect,
      let window = webview?.window
    else { return }
    keyboard = max(0, window.bounds.maxY - window.convert(frame, from: nil).minY)
  }

  @objc private func keyboardHidden(_ notification: Notification) {
    keyboard = 0
  }

  @objc private func becameActive(_ notification: Notification) {
    // The system's scheme may have changed while the app was away.
    applyScheme()
  }

  /// The bars take the scheme the page asked for. Where that is the system's own, nothing is forced, and the bars
  /// and the page follow the system as it changes. Where the app holds a scheme of its own, the window takes it and
  /// the page keeps the system's: its `prefers-color-scheme` still tells the truth, so "follow the system" in the
  /// app can come back. Forcing the window alone would answer the page with its own choice for ever.
  private func applyScheme() {
    guard let asked = asked, let webview = webview, let window = webview.window else { return }
    let system = window.windowScene?.screen.traitCollection.userInterfaceStyle ?? .unspecified
    if asked == system {
      window.overrideUserInterfaceStyle = .unspecified
      webview.overrideUserInterfaceStyle = .unspecified
    } else {
      window.overrideUserInterfaceStyle = asked
      webview.overrideUserInterfaceStyle = system
    }
  }

  @objc public func getInsets(_ invoke: Invoke) {
    DispatchQueue.main.async {
      let safe = self.webview?.window?.safeAreaInsets ?? .zero
      invoke.resolve(
        InsetsAnswer(
          top: Double(safe.top), right: Double(safe.right), bottom: Double(safe.bottom), left: Double(safe.left),
          keyboard: Double(self.keyboard)))
    }
  }

  @objc public func setSystemBars(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(SystemBarsArgs.self)
    DispatchQueue.main.async {
      guard let webview = self.webview, let window = webview.window else {
        invoke.reject("The system bars were not set: the page has no window yet")
        return
      }
      // The status bar's default style follows the window's scheme: dark words on a light page, light on a dark one.
      self.asked = args.theme == "light" ? .light : .dark
      self.applyScheme()
      if let background = args.background, let ground = UIColor(opaqueHex: background) {
        // What shows behind the page while it loads and where it gives way (the keyboard, a turn of the phone).
        window.backgroundColor = ground
        webview.superview?.backgroundColor = ground
        webview.scrollView.backgroundColor = ground
        if #available(iOS 15.0, *) { webview.underPageBackgroundColor = ground }
      }
      invoke.resolve()
    }
  }

  /// Covers the page with the launch screen, or with the system's ground where the app has none, until `appReady`
  /// or the timeout.
  private func holdFirstFrame(over webview: WKWebView, for seconds: Double) {
    guard let host = webview.superview else {
      NSLog("tauri-plugin-sigrid: holdFirstFrame was not applied, the webview is not in a view yet")
      return
    }
    var held: UIView?
    if let name = Bundle.main.object(forInfoDictionaryKey: "UILaunchStoryboardName") as? String,
      Bundle.main.path(forResource: name, ofType: "storyboardc") != nil
    {
      held = UIStoryboard(name: name, bundle: nil).instantiateInitialViewController()?.view
    }
    let view = held ?? UIView()
    if held == nil { view.backgroundColor = .systemBackground }
    view.frame = host.bounds
    view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    host.addSubview(view)
    cover = view
    DispatchQueue.main.asyncAfter(deadline: .now() + seconds) { [weak self] in self?.reveal() }
  }

  private func reveal() {
    guard let view = cover else { return }
    cover = nil
    if UIAccessibility.isReduceMotionEnabled {
      view.removeFromSuperview()
      return
    }
    UIView.animate(withDuration: 0.12, animations: { view.alpha = 0 }, completion: { _ in view.removeFromSuperview() })
  }

  @objc public func appReady(_ invoke: Invoke) {
    DispatchQueue.main.async {
      self.reveal()
      invoke.resolve()
    }
  }

  @objc public func getSystemAccent(_ invoke: Invoke) {
    // iOS has no accent the person chooses for the whole system: no value, and the page keeps its own colour.
    invoke.resolve(AccentAnswer(value: nil))
  }

  @objc public func share(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(ShareArgs.self)
    var items: [Any] = []
    if let text = args.text { items.append(SharedText(text: text, subject: args.title)) }
    if let link = args.url {
      // A link that is not an address is still shared, as the words it is.
      if let address = URL(string: link) { items.append(address) } else { items.append(link) }
    }
    for file in args.files ?? [] {
      let address = file.hasPrefix("file://") ? URL(string: file) ?? URL(fileURLWithPath: file) : URL(fileURLWithPath: file)
      // A file that is not there would open a sheet with nothing in it, and no word to the page.
      guard FileManager.default.fileExists(atPath: address.path) else {
        invoke.reject("The share sheet did not open: \(address.lastPathComponent) was not found")
        return
      }
      items.append(address)
    }
    DispatchQueue.main.async {
      // UIKit refuses to present from a controller that is already presenting: take the one on top.
      var presenter = self.manager.viewController
      while let presented = presenter?.presentedViewController, !presented.isBeingDismissed { presenter = presented }
      guard let from = presenter else {
        invoke.reject("The share sheet did not open: the app has no view to present it from")
        return
      }
      let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
      // An iPad shows the sheet as a popover, which needs a place to point at.
      UIUtils.centerPopover(rootViewController: from, popoverController: sheet)
      from.present(sheet, animated: true) { invoke.resolve() }
    }
  }
}

extension UIColor {
  /// An opaque `#rrggbb`, as the Rust side lets through.
  fileprivate convenience init?(opaqueHex: String) {
    guard opaqueHex.count == 7, opaqueHex.hasPrefix("#"), let rgb = UInt32(opaqueHex.dropFirst(), radix: 16) else { return nil }
    self.init(
      red: CGFloat((rgb >> 16) & 0xff) / 255, green: CGFloat((rgb >> 8) & 0xff) / 255, blue: CGFloat(rgb & 0xff) / 255, alpha: 1)
  }
}

@_cdecl("init_plugin_sigrid")
func initPlugin() -> Plugin {
  return SigridPlugin()
}

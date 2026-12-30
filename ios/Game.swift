import AVFoundation
import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {}

final class GameScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private var game: GameController? { window?.rootViewController as? GameController }

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = GameController()
        self.window = window
        window.makeKeyAndVisible()
    }

    func sceneDidBecomeActive(_ scene: UIScene) { game?.start() }
    func sceneWillResignActive(_ scene: UIScene) { game?.pause() }
    func sceneDidDisconnect(_ scene: UIScene) {
        game?.pause()
        window = nil
    }
}

#if !PLASMA
final class GameController: UIViewController {
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func loadView() {
        let saved = UserDefaults.standard.data(forKey: "profile") ?? Data()
        view = GameSurface(profile: saved, save: { UserDefaults.standard.set($0, forKey: "profile") },
                           share: { [weak self] in self?.shareScore($0) })
    }

    func start() { (view as? GameSurface)?.start() }
    func pause() { (viewIfLoaded as? GameSurface)?.pause() }

    private func shareScore(_ score: Int32) {
        guard presentedViewController == nil else { return }
        let text = "I scored \(score) in Hemoglobird! Can you beat it?"
        let share = UIActivityViewController(activityItems: [text], applicationActivities: nil)
        if let popover = share.popoverPresentationController {
            popover.sourceView = view
            popover.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            popover.permittedArrowDirections = []
        }
        present(share, animated: true)
    }
}
#endif

// Plasma and the direct UIKit host share the same canvas, clock and input path.
final class GameSurface: UIView {
    private let game: BloodGame
    private let save: (Data) -> Void
    private let share: (Int32) -> Void
    private var viewport: CGSize = .zero
    private var safe = UIEdgeInsets.zero
    private var link: CADisplayLink?
    private let colors = CGColorSpaceCreateDeviceRGB()
    private var clips = [[AVAudioPlayer]]()
    private var muted = false
    private var touch: UITouch?

    init(profile: Data, save: @escaping (Data) -> Void, share: @escaping (Int32) -> Void) {
        guard let url = Bundle.main.url(forResource: "game", withExtension: "pack"),
              let data = try? Data(contentsOf: url, options: .mappedIfSafe) else {
            fatalError("Missing bundled game.pack")
        }
        game = BloodGame(pack: data, profile: profile, seed: UInt32.random(in: 1...UInt32.max))
        self.save = save
        self.share = share
        super.init(frame: .zero)
        backgroundColor = UIColor(red: 27/255, green: 11/255, blue: 48/255, alpha: 1)
        layer.magnificationFilter = .nearest
        layer.minificationFilter = .nearest
        isMultipleTouchEnabled = false

        let audio = AVAudioSession.sharedInstance()
        try? audio.setCategory(.ambient)
        clips = ["wing", "point", "hit", "die", "swoosh", "bite"].map { name in
            guard let url = Bundle.main.url(forResource: name, withExtension: "wav") else { return [] }
            return (0..<2).compactMap { _ -> AVAudioPlayer? in
                guard let sound = try? AVAudioPlayer(contentsOf: url) else { return nil }
                sound.volume = 0.65
                sound.prepareToPlay()
                return sound
            }
        }
    }

    required init?(coder: NSCoder) { fatalError("GameSurface requires a profile") }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        // The Plasma storage reply may mount this view after sceneDidBecomeActive.
        if window?.windowScene?.activationState == .foregroundActive { start() }
        else { pause() }
    }

    override func safeAreaInsetsDidChange() {
        super.safeAreaInsetsDidChange()
        setNeedsLayout()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        let insets = safeAreaInsets
        guard !bounds.isEmpty, viewport != bounds.size || safe != insets else { return }
        viewport = bounds.size
        safe = insets
        // UIKit points are also used by touches. Blood chooses an aspect-matched canvas.
        touch = nil
        game.resize(width: Int32(bounds.width), height: Int32(bounds.height),
                    top: Int32(insets.top.rounded(.up)),
                    side: Int32(max(insets.left, insets.right).rounded(.up)))
    }

    func start() {
        guard link == nil else { return }
        try? AVAudioSession.sharedInstance().setActive(true)
        let display = CADisplayLink(target: self, selector: #selector(drawFrame(_:)))
        if let screen = window?.windowScene?.screen, screen.maximumFramesPerSecond > 60 {
            let maximum = Float(min(120, screen.maximumFramesPerSecond))
            display.preferredFrameRateRange = CAFrameRateRange(minimum: 60, maximum: maximum, preferred: maximum)
        }
        link = display
        display.add(to: .main, forMode: .common)
    }

    func pause() {
        guard let link else { return }
        link.invalidate()
        self.link = nil
        touch = nil
        requests(game.input(.background))
        stopSounds()
        try? AVAudioSession.sharedInstance().setActive(false)
    }

    @objc private func drawFrame(_ display: CADisplayLink) {
        let flags = game.frame(UInt64(display.timestamp * 1_000_000_000))
        if flags.contains(.image), let provider = CGDataProvider(data: game.rgba as CFData),
           let image = CGImage(width: game.width, height: game.height, bitsPerComponent: 8, bitsPerPixel: 32,
                               bytesPerRow: game.width * 4, space: colors,
                               bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.last.rawValue),
                               provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent) {
            layer.contents = image
        }
        requests(flags)
    }

    private func stopSounds() {
        for voices in clips { for sound in voices where sound.isPlaying { sound.stop() } }
    }

    private func requests(_ flags: BloodGame.Requests) {
        let off = flags.contains(.muted)
        if off && !muted { stopSounds() }
        muted = off
        if !off {
            for (index, voices) in clips.enumerated() where flags.play(index) {
                if let sound = voices.first(where: { !$0.isPlaying }) ?? voices.first {
                    sound.currentTime = 0
                    sound.play()
                }
            }
        }
        if flags.contains(.save) { save(game.profile) }
        if flags.contains(.share) { share(game.score) }
    }

    private func send(_ kind: BloodGame.Event, _ touches: Set<UITouch>) {
        guard let finger = touch, touches.contains(finger) else { return }
        let point = finger.location(in: self)
        if kind == .up || kind == .cancel { touch = nil }
        requests(game.input(kind, x: Int32(point.x), y: Int32(point.y)))
    }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
        if touch == nil { touch = touches.first }
        send(.down, touches)
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) { send(.up, touches) }
    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) { send(.drag, touches) }
    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) { send(.cancel, touches) }
}

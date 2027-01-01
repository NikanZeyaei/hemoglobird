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

    var game: GameSurface? { viewIfLoaded as? GameSurface }
    func start() { loadViewIfNeeded(); game?.start() }
    func pause() { game?.pause() }

    private func shareScore(_ score: Int32) {
        guard presentedViewController == nil else { return }
        let text = "I scored \(score) in Hemoglobird! Can you beat it?"
        let share = UIActivityViewController(activityItems: receiptItems(text), applicationActivities: nil)
        if let popover = share.popoverPresentationController {
            popover.sourceView = view
            popover.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            popover.permittedArrowDirections = []
        }
        present(share, animated: true)
    }
}
#endif

extension GameController {
    func receiptItems(_ text: String) -> [Any] {
        var items: [Any] = [text]
        if let image = game?.receipt { items.append(image) }
        return items
    }
}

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
    private var music: AVAudioPlayer?
    private var playing = false
    private var frameImage: CGImage?
    private let wing = UISelectionFeedbackGenerator()
    private let point = UIImpactFeedbackGenerator(style: .light)
    private let impact = UIImpactFeedbackGenerator(style: .heavy)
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
        clips = ["wing", "point", "hit", "die", "swoosh", "bite", "rush", "snap"].map { name in
            guard let url = Bundle.main.url(forResource: name, withExtension: "wav") else { return [] }
            return (0..<2).compactMap { _ -> AVAudioPlayer? in
                guard let sound = try? AVAudioPlayer(contentsOf: url) else { return nil }
                sound.volume = 0.65
                sound.prepareToPlay()
                return sound
            }
        }
        if let track = Bundle.main.url(forResource: "afterdark", withExtension: "wav") {
            music = try? AVAudioPlayer(contentsOf: track)
            music?.numberOfLoops = -1
            music?.volume = 0.32
            music?.prepareToPlay()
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
            frameImage = image
            layer.contents = image
        }
        requests(flags)
    }

    private func stopSounds() {
        for voices in clips { for sound in voices where sound.isPlaying { sound.stop() } }
    }

    var receipt: UIImage? {
        guard let frameImage,
              let card = frameImage.cropping(to: CGRect(x: (frameImage.width - 288) / 2,
                                                        y: (frameImage.height - 512) / 2,
                                                        width: 288, height: 512)) else { return nil }
        let format = UIGraphicsImageRendererFormat()
        format.scale = 3
        format.opaque = true
        let rect = CGRect(x: 0, y: 0, width: 288, height: 512)
        return UIGraphicsImageRenderer(size: rect.size, format: format).image { context in
            context.cgContext.interpolationQuality = .none
            UIImage(cgImage: card).draw(in: rect)
        }
    }

    private func requests(_ flags: BloodGame.Requests) {
        let off = flags.contains(.muted)
        if off && !muted { stopSounds() }
        muted = off
        let flight = flags.contains(.flight)
        let playMusic = link != nil && !off && flight
        if playMusic != playing {
            if playMusic { music?.play() } else { music?.pause() }
            playing = playMusic
        }
        if flags.play(2) { music?.currentTime = 0 }
        if link != nil && !off {
            if flags.play(2) { impact.impactOccurred() }
            else if flight && flags.play(1) { point.impactOccurred() }
            else if flight && flags.play(0) { wing.selectionChanged() }
            for index in 0..<6 where flags.play(index) {
                let strong = index == 1 ? 6 : index == 5 ? 7 : index
                let voices = flags.contains(.rush) && !clips[strong].isEmpty ? clips[strong] : clips[index]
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

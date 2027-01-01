import UIKit

// Plasma owns the screen tree and services. Only the game surface needs a frame clock.
final class GameController: UIViewController {
    private let engine = Engine()
    private lazy var modules = Modules(engine: engine, root: view)
    private lazy var renderer = Renderer(root: view, engine: engine)
    private(set) weak var game: GameSurface?

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 27/255, green: 11/255, blue: 48/255, alpha: 1)
        engine.setFramesActive(false)
        _ = modules
        renderer.makeGame = { [weak self, engine = engine] node in
            let events = GameEvents(engine: engine, node: node)
            let surface = GameSurface(profile: events.profile, save: events.save, share: events.share)
            self?.game = surface
            return surface
        }
        engine.onChange = { [weak self] in self?.renderer.render() }
        engine.onStop = { [weak self] in
            DispatchQueue.main.async { self?.showFailure() }
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        engine.update(view)
    }

    func start() {
        loadViewIfNeeded()
        engine.setFramesActive(true)
        game?.start()
    }

    func pause() {
        engine.setFramesActive(false)
        game?.pause()
    }

    private func showFailure() {
        pause()
        modules.shutdown()
        game?.removeFromSuperview()
        let message = UILabel(frame: view.bounds.insetBy(dx: 24, dy: 24))
        message.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        message.numberOfLines = 0
        message.textAlignment = .center
        message.text = "The game stopped. Close and reopen Hemoglobird to play again."
        view.addSubview(message)
    }
}

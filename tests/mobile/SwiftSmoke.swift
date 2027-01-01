import Foundation

// Use the real Swift adapter and a host static library, without requiring UIKit.
@main
struct SwiftSmoke {
    static func main() throws {
        let data = try Data(contentsOf: URL(fileURLWithPath: "build/mobile/game.pack"))
        let game = BloodGame(pack: data, profile: Data(), seed: 1)
        game.resize(width: 288, height: 624, top: 32, side: 0)
        precondition(game.width == 288 && game.height == 624)
        precondition(game.frame(1).contains(.image))
        precondition(game.rgba.prefix(4).elementsEqual([27, 11, 48, 255]))

        func tap(_ x: Int32, _ y: Int32) -> BloodGame.Requests {
            game.input(.down, x: x, y: y).union(game.input(.up, x: x, y: y))
        }
        // Cancel a pressed button, then tap the sound control below the safe inset.
        _ = game.input(.down, x: 80, y: 386)
        _ = game.input(.cancel)
        precondition(game.input(.up, x: 80, y: 386).isEmpty)
        precondition(tap(258, 61) == [.muted, .save])
        let restored = BloodGame(pack: data, profile: game.profile, seed: 2)
        restored.resize(width: 960, height: 512, top: 0, side: 58)
        precondition(restored.frame(1).contains(.muted))
        _ = restored.input(.down, x: 872, y: 29)
        let unmute = restored.input(.up, x: 872, y: 29)
        precondition(unmute.contains(.save) && !unmute.contains(.muted) && unmute.play(0))
        precondition(tap(258, 61).play(0))
        _ = game.profile
        precondition(tap(80, 386).play(4))
        let launch = tap(144, 266)
        precondition(launch.play(0) && launch.contains(.flight))
        precondition(!game.input(.background).contains(.flight))
        _ = game.frame(4_000_000_000)
        precondition(game.frame(4_100_000_000).isEmpty)
        precondition(tap(144, 297).play(4))
        for tick in 1...40 { _ = game.frame(4_100_000_000 + UInt64(tick) * 50_000_000) }
        precondition(tap(202, 450).contains(.share))
        precondition(game.score == 0 && game.profile == Data("v1 0 0 1 0 0 0 0 0\n".utf8))
        print("Swift passed display, safe areas, cancellation, audio, save, reload, pause and sharing")
    }
}

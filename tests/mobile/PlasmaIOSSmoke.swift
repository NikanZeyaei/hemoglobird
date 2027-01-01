import Foundation

// Use the shipped event callbacks, Plasma's Swift wire codec, and all three libraries.
@main
struct PlasmaIOSSmoke {
    static func main() throws {
        let pack = try Data(contentsOf: URL(fileURLWithPath: "build/mobile/game.pack"))
        let taps = try String(contentsOfFile: CommandLine.arguments[1], encoding: .utf8)
        let flaps = Set(taps.split(whereSeparator: { $0.isWhitespace }).map { Int($0)! })
        for hz in [60, 120] {
            var saved = ""
            var shared = ""
            func launch() -> Engine {
                let engine = Engine()
                engine.onStop = { fatalError("Plasma stopped") }
                engine.onCall = { [weak engine] token, module, method, payload in
                    let args = payload as! [String]
                    switch (module, method) {
                    case ("statusbar", "style"): engine?.reply(token, false, 404, "")
                    case ("storage", "load"):
                        precondition(args == ["profile"])
                        engine?.reply(token, !saved.isEmpty, saved.isEmpty ? 404 : 200, saved)
                    case ("storage", "set"):
                        precondition(args[0] == "profile")
                        saved = args[1]
                        engine?.reply(token, true, 200, "")
                    case ("share", "text"):
                        shared = args[0]
                        engine?.reply(token, true, 200, "sharedAction")
                    default: fatalError("Unexpected call \(module).\(method)")
                    }
                }
                return engine
            }

            func screen(_ engine: Engine, _ width: Float, _ height: Float, _ top: Float, _ side: Float) -> Node {
                engine.update([0, width.bitPattern, height.bitPattern, Float(3).bitPattern, Float(1).bitPattern,
                               0, top.bitPattern, side.bitPattern, Float(20).bitPattern, side.bitPattern, 0, 0, 18, 0])
                let root = engine.roots.first!
                let node = root.children.first!
                precondition(root.kind == "RNCSafeAreaProvider" && node.kind == "Hemoglobird")
                let tree = BNNodeNew()!, layout = BNNodeNew()!
                defer { BNNodeFreeRecursive(tree) }
                layoutStyle(tree, root.props)
                layoutStyle(layout, node.props)
                BNNodeInsertChild(tree, layout, 0)
                var cache = [UInt8](repeating: 0, count: 192 * 1024)
                let capacity = cache.count
                precondition(BNNodeCalculateCached(tree, width, height, .LTR, &cache, capacity) != 0)
                precondition(BNNodeLayoutGetWidth(layout) == width && BNNodeLayoutGetHeight(layout) == height)
                return node
            }

            let engine = launch()
            let node = screen(engine, 288, 624, 32, 0)
            let events = GameEvents(engine: engine, node: node)
            precondition(events.profile.isEmpty)
            let game = BloodGame(pack: pack, profile: events.profile, seed: 1)
            game.resize(width: 288, height: 624, top: 32, side: 0)
            func tap(_ x: Int32, _ y: Int32) -> BloodGame.Requests {
                game.input(.down, x: x, y: y).union(game.input(.up, x: x, y: y))
            }
            precondition(tap(80, 386).play(4))
            var points = 0, bites = 0
            for tick in 0...2000 {
                if tick == 420 || tick == 600 {
                    let wide = tick == 420
                    let w: Int32 = wide ? 960 : 288, h: Int32 = wide ? 512 : 624
                    let top: Int32 = wide ? 0 : 32, side: Int32 = wide ? 58 : 0
                    precondition(screen(engine, Float(w), Float(h), Float(top), Float(side)) === node)
                    game.resize(width: w, height: h, top: top, side: side)
                }
                if tick % (120 / hz) == 0 {
                    let flags = game.frame(1 + (UInt64(tick) * 1_000_000_000 + 119) / 120)
                    if flags.contains(.save) { events.save(game.profile) }
                    if flags.play(1) { points += 1 }
                    if flags.play(5) { bites += 1 }
                    if flags.play(1) || flags.play(5) {
                        precondition(flags.contains(.flight) && flags.contains(.rush) == (game.score >= 10))
                    }
                    if flags.play(2) { precondition(!flags.contains(.flight)) }
                }
                if tick == 400 { _ = game.input(.background) }
                if tick == 450 { precondition(tap(480, 241).play(4)) }
                if flaps.contains(tick) { precondition(tap(144, 266).play(0)) }
            }
            precondition(points == 10 && bites == 10 && game.score == 10 && saved == "v1 0 0 1 10 0 0 0 0\n")
            precondition(tap(202, 450).contains(.share))
            events.share(game.score)
            precondition(shared == "I scored 10 in Hemoglobird! Can you beat it?")
            let next = launch()
            let reload = GameEvents(engine: next, node: screen(next, 1024, 1366, 24, 0))
            precondition(reload.profile == Data(saved.utf8))
            let tablet = BloodGame(pack: pack, profile: reload.profile, seed: 2)
            tablet.resize(width: 1024, height: 1366, top: 24, side: 0)
            precondition(tablet.frame(1).contains(.image) && tablet.profile == reload.profile)
            print("Plasma Swift passed \(hz) Hz, 10 points, pause, rotation, storage, share and tablet reload")
        }
    }
}

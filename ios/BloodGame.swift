import Foundation

// Match mobile/game.blood. All calls, including destruction, run on the UI thread.
final class BloodGame {
    enum Event: Int32 { case background = 0, down, up, drag, cancel }

    struct Requests: OptionSet {
        let rawValue: UInt32
        static let image = Requests(rawValue: 1)
        static let save = Requests(rawValue: 64)
        static let share = Requests(rawValue: 128)
        static let muted = Requests(rawValue: 512)
        static let flight = Requests(rawValue: 2048)
        static let rush = Requests(rawValue: 4096)

        func play(_ index: Int) -> Bool { rawValue & (index == 5 ? 1024 : 2 << index) != 0 }
    }

    private let handle: UInt64
    private var pixels = [UInt8]()
    private(set) var width = 0
    private(set) var height = 0

    init(pack data: Data, profile saved: Data, seed: UInt32) {
        handle = data.withUnsafeBytes { (pack: UnsafeRawBufferPointer) in
            saved.withUnsafeBytes { (profile: UnsafeRawBufferPointer) in
                hgb_open(pack.bindMemory(to: UInt8.self).baseAddress, pack.count,
                         profile.bindMemory(to: UInt8.self).baseAddress, profile.count, seed)
            }
        }
        precondition(handle != 0, "Cannot load Blood game resources")
    }

    deinit { hgb_close(handle) }

    func resize(width w: Int32, height h: Int32, top: Int32, side: Int32) {
        let size = hgb_resize(handle, w, h, top, side)
        guard size > 0 else { return }
        width = Int(size >> 16)
        height = Int(size & 65535)
        let count = width * height * 4
        if pixels.count != count { pixels = [UInt8](repeating: 0, count: count) }
    }

    func input(_ event: Event, x: Int32 = 0, y: Int32 = 0) -> Requests {
        Requests(rawValue: hgb_input(handle, event.rawValue, x, y))
    }

    func frame(_ time: UInt64) -> Requests {
        let count = pixels.count
        guard count > 0 else { return [] }
        return Requests(rawValue: hgb_frame(handle, time, &pixels, count))
    }

    var rgba: Data { Data(pixels) }
    var score: Int32 { hgb_score(handle) }

    var profile: Data {
        var bytes = [UInt8](repeating: 0, count: 128)
        let count = Int(hgb_profile(handle, &bytes, 128))
        return Data(bytes.prefix(count))
    }
}

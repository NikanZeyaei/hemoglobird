import Foundation

// Only profile and score cross the Plasma event bridge. Frames stay on the surface.
struct GameEvents {
    private weak var engine: Engine?
    private let id: Int
    let profile: Data

    init(engine: Engine, node: Node) {
        self.engine = engine
        id = node.id
        profile = Data((node.props["value"] as? String ?? "").utf8)
    }

    func save(_ data: Data) {
        engine?.step("topSave", id, ["value": String(decoding: data, as: UTF8.self)])
    }

    func share(_ score: Int32) {
        engine?.step("topShare", id, ["score": Int(score)])
    }
}

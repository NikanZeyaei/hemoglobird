"""Run Plasma's Swift wire codec and Engine against Blood on a Foundation-only host.

Strip platform presentation, scene environment collection and fault logging from
a temporary test copy. Fail if the game unexpectedly requests an animation.
"""
from pathlib import Path

wire = Path("ios/Wire.swift").read_text()


def replace_section(start, end, replacement=""):
    global wire
    a = wire.index(start)
    b = wire.index(end, a)
    wire = wire[:a] + replacement + wire[b:]


replace_section("import UIKit", "final class Node", "import Foundation\n")
replace_section("        case 10:", "        case 11:", '        case 10: fatalError("Unexpected transform")\n')
replace_section("    private var lastFrame:", "    private var environment:")
replace_section("    private static let live", "    private var opened",
                '    private static func requireRelaunch() { fatalError("Plasma runtime trap") }\n')
replace_section("    func start(_ view:", "        guard environment !=",
                "    func update(_ words: [UInt32]) {\n")
replace_section("    private final class FrameTarget", "    private func node()",
                '    private func requestFrame() { fatalError("Unexpected frame request") }\n')
replace_section("                if let (duration, flags)", "                paintChanges = nil",
                "                precondition(animation == nil)\n                onChange()\n")
for line in wire.splitlines():
    if any(t in line for t in ["frame?.", "frame = nil", "frameRequested =", "Self.live.",
                                "let reason = blood_last_trap_msg()", "Logger().error"]):
        continue
    print(line)

# Exercise the iOS renderer's real style conversion on the emitted safe-area tree.
renderer = Path("ios/Renderer.swift").read_text()
style = renderer[renderer.index("private let alignment:"):renderer.index("private final class TouchObserver")]
print("typealias Props = [String: Any]")
print(style.replace("private func layoutStyle", "func layoutStyle"))

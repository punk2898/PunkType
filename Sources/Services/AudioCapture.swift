@preconcurrency import AVFoundation
import PTObjC

// MARK: - Audio Capture helpers
// Shared by both speech engines. AVAudioEngine raises Objective-C exceptions
// (which Swift cannot catch → the whole app aborts) when the mic tap's format
// no longer matches the hardware — e.g. a Lark/Feishu meeting or a Bluetooth
// headset switches the input device or its sample rate. Three defences:
//   1. a fresh engine per recording, so the format is read from the device as
//      it is *now*, not cached from an earlier session;
//   2. validate that format before tapping;
//   3. run installTap / start through an ObjC shim that turns any remaining
//      exception into a thrown Swift error.

enum AudioCapture {

    struct MicUnavailable: LocalizedError {
        let detail: String
        var errorDescription: String? {
            "麦克风刚切换（比如飞书开会、换耳机），这次没录上，请再按一次。"
        }
    }

    /// The input node's current format, or a thrown error if it isn't usable.
    static func validatedInputFormat(of engine: AVAudioEngine) throws -> AVAudioFormat {
        let node = engine.inputNode
        let format = node.outputFormat(forBus: 0)
        let hardware = node.inputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else {
            throw MicUnavailable(detail: "无输入格式 \(format)")
        }
        guard hardware.sampleRate == format.sampleRate else {
            throw MicUnavailable(detail: "格式不一致 硬件=\(hardware.sampleRate)Hz 采集=\(format.sampleRate)Hz")
        }
        return format
    }

    /// installTap that throws instead of aborting the app.
    static func installTap(
        on engine: AVAudioEngine,
        format: AVAudioFormat,
        block: @escaping AVAudioNodeTapBlock
    ) throws {
        var error: NSError?
        let ok = PTCatchObjCException({
            engine.inputNode.installTap(onBus: 0, bufferSize: 1024, format: format, block: block)
        }, &error)
        if !ok { throw MicUnavailable(detail: "installTap: \(error?.localizedDescription ?? "?")") }
    }

    /// engine.start() that also survives an Objective-C exception.
    static func start(_ engine: AVAudioEngine) throws {
        var thrown: Error?
        var error: NSError?
        let ok = PTCatchObjCException({
            do { try engine.start() } catch { thrown = error }
        }, &error)
        if !ok { throw MicUnavailable(detail: "start: \(error?.localizedDescription ?? "?")") }
        if let thrown { throw thrown }
    }

    /// Stop the engine and remove our tap; safe to call in any state.
    static func teardown(_ engine: AVAudioEngine) {
        _ = PTCatchObjCException({
            if engine.isRunning { engine.stop() }
            engine.inputNode.removeTap(onBus: 0)
        }, nil)
    }
}

// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "PunkType",
    platforms: [
        .macOS(.v14)
    ],
    targets: [
        // Tiny Objective-C shim: turns NSExceptions (which Swift can't catch)
        // into Swift errors, so an AVAudioEngine assertion can't abort the app.
        .target(
            name: "PTObjC",
            path: "ObjCSupport"
        ),
        .executableTarget(
            name: "PunkType",
            dependencies: ["PTObjC"],
            path: "Sources"
        )
    ]
)

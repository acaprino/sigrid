// swift-tools-version:5.3

import PackageDescription

let package = Package(
  name: "tauri-plugin-sigrid",
  platforms: [
    .macOS(.v10_13),
    .iOS(.v13),
  ],
  products: [
    .library(
      name: "tauri-plugin-sigrid",
      type: .static,
      targets: ["tauri-plugin-sigrid"])
  ],
  dependencies: [
    .package(name: "Tauri", path: "../.tauri/tauri-api")
  ],
  targets: [
    .target(
      name: "tauri-plugin-sigrid",
      dependencies: [
        .byName(name: "Tauri")
      ],
      path: "Sources")
  ]
)

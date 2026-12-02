// Offline macOS utility. No PDF rendering is performed by the website.
// Usage: swift scripts/generate-pdf-thumbnail.swift input.pdf output.png
import AppKit
import Foundation
import PDFKit

if CommandLine.arguments.count == 2 && CommandLine.arguments[1] == "--check" {
    print("PDFKit and AppKit are available.")
    exit(0)
}

guard CommandLine.arguments.count == 3 else {
    fputs("Usage: swift scripts/generate-pdf-thumbnail.swift input.pdf output.png\n", stderr)
    exit(1)
}

let inputURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outputURL = URL(fileURLWithPath: CommandLine.arguments[2])

guard outputURL.pathExtension.lowercased() == "png",
      inputURL.standardizedFileURL != outputURL.standardizedFileURL,
      let document = PDFDocument(url: inputURL),
      let page = document.page(at: 0) else {
    fputs("Expected a readable PDF input and a separate PNG output path.\n", stderr)
    exit(1)
}

let image = page.thumbnail(of: NSSize(width: 900, height: 1200), for: .cropBox)
guard let tiff = image.tiffRepresentation,
      let bitmap = NSBitmapImageRep(data: tiff),
      let png = bitmap.representation(using: .png, properties: [:]) else {
    fputs("Could not render the first PDF page.\n", stderr)
    exit(1)
}

do {
    try FileManager.default.createDirectory(
        at: outputURL.deletingLastPathComponent(),
        withIntermediateDirectories: true
    )
    try png.write(to: outputURL, options: .atomic)
    print("Generated first-page thumbnail: \(outputURL.lastPathComponent) (\(png.count) bytes)")
} catch {
    fputs("Could not save thumbnail: \(error.localizedDescription)\n", stderr)
    exit(1)
}

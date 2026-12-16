// Usage: swift pdf-extract.swift <deck.pdf> <outDir>
// Writes outDir/text.txt (every page's text, headed "===== PAGE n =====") and outDir/pNNN.jpg thumbnails (960×540).
// Uses macOS PDFKit, so it needs no Python packages.
import PDFKit
import AppKit
let a = CommandLine.arguments
let doc = PDFDocument(url: URL(fileURLWithPath: a[1]))!
let outDir = a[2]
var text = ""
for i in 0..<doc.pageCount {
  let p = doc.page(at: i)!
  text += "\n===== PAGE \(i+1) =====\n" + (p.string ?? "")
  let img = p.thumbnail(of: NSSize(width: 960, height: 540), for: .mediaBox)
  if let t = img.tiffRepresentation, let r = NSBitmapImageRep(data: t), let d = r.representation(using: .jpeg, properties: [.compressionFactor: 0.7]) {
    try? d.write(to: URL(fileURLWithPath: String(format: "%@/p%03d.jpg", outDir, i+1)))
  }
}
try! text.write(toFile: outDir + "/text.txt", atomically: true, encoding: .utf8)
print("pages", doc.pageCount)

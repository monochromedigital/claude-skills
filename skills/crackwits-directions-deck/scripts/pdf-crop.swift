// Usage: swift pdf-crop.swift <deck.pdf> <page> <out.jpg> <x0> <y0> <x1> <y1> <outW> <outH>
// Crops a region of a PDF page, given in the 960×540 thumbnail coordinates pdf-extract.swift produces,
// and renders it sharp at outW×outH. Use it to lift stand-in screenshots from mock-up slides.
import PDFKit
import AppKit
let a = CommandLine.arguments
let doc = PDFDocument(url: URL(fileURLWithPath: a[1]))!
let page = doc.page(at: Int(a[2])! - 1)!
let box = page.bounds(for: .mediaBox)
let k = box.width / 960
let r = [3, 4, 5, 6].map { CGFloat(Double(a[$0 + 1])!) * k }
let outW = Int(a[8])!, outH = Int(a[9])!
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: outW, pixelsHigh: outH, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
let ctx = NSGraphicsContext(bitmapImageRep: rep)!
NSGraphicsContext.current = ctx
let cg = ctx.cgContext
cg.setFillColor(NSColor(calibratedRed: 0.137, green: 0.129, blue: 0.133, alpha: 1).cgColor)
cg.fill(CGRect(x: 0, y: 0, width: outW, height: outH))
let cw = r[2] - r[0], ch = r[3] - r[1]
let s = max(CGFloat(outW) / cw, CGFloat(outH) / ch)
// PDF origin is bottom-left; thumbnail y runs top-down
cg.translateBy(x: CGFloat(outW) / 2, y: CGFloat(outH) / 2)
cg.scaleBy(x: s, y: s)
cg.translateBy(x: -(r[0] + cw / 2), y: -(box.height - (r[1] + ch / 2)))
page.draw(with: .mediaBox, to: cg)
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .jpeg, properties: [.compressionFactor: 0.86])!.write(to: URL(fileURLWithPath: a[3]))

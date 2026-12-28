// Liest ein Bild (JPG, PNG, HEIC, WebP, PDF Seite 1), gibt Graustufen und Farbigkeit, ein kleines JPEG und den erkannten Text zurück.
// Aufruf: sehen <bild> <graustufen.raw> <klein.jpg>   Alles läuft auf diesem Mac (Apple Vision), nichts geht ins Netz.
import AppKit
import Vision

func ende(_ s: String) -> Never { FileHandle.standardError.write((s + "\n").data(using: .utf8)!); exit(1) }
let a = CommandLine.arguments
guard a.count == 4 else { ende("Aufruf: sehen <bild> <raw> <jpg>") }
guard let bild = NSImage(contentsOfFile: a[1]), let rep = bild.representations.first else { ende("Bild nicht lesbar") }
let bw = rep.pixelsWide > 0 ? CGFloat(rep.pixelsWide) : bild.size.width * 2, bh = rep.pixelsHigh > 0 ? CGFloat(rep.pixelsHigh) : bild.size.height * 2
guard bw > 1, bh > 1 else { ende("Bild ohne Größe") }

func zeichne(_ maxSeite: CGFloat, vergroessern: Bool) -> CGImage {
  var f = maxSeite / max(bw, bh); if !vergroessern { f = min(1, f) }
  let w = max(1, Int(bw * f)), h = max(1, Int(bh * f))
  guard let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { ende("Kein Speicher") }
  c.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); c.fill(CGRect(x: 0, y: 0, width: w, height: h)); c.interpolationQuality = .high
  NSGraphicsContext.current = NSGraphicsContext(cgContext: c, flipped: false)
  bild.draw(in: NSRect(x: 0, y: 0, width: w, height: h)) // NSImage beachtet dabei die Drehung aus der Kamera
  guard let bild = c.makeImage() else { ende("Bild nicht lesbar") }
  return bild
}

let gross = zeichne(max(1200, min(2000, max(bw, bh))), vergroessern: true), w = gross.width, h = gross.height
var grau = [UInt8](repeating: 255, count: w * h), rgba = [UInt8](repeating: 255, count: w * h * 4), bunt = [UInt8](repeating: 0, count: w * h)
rgba.withUnsafeMutableBytes { p in
  let c = CGContext(data: p.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  c.draw(gross, in: CGRect(x: 0, y: 0, width: w, height: h))
}
for i in 0..<(w * h) { let r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2]; bunt[i] = max(r, g, b) - min(r, g, b) }
grau.withUnsafeMutableBytes { p in
  let c = CGContext(data: p.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
  c.draw(gross, in: CGRect(x: 0, y: 0, width: w, height: h))
}
do {
  try Data(grau + bunt).write(to: URL(fileURLWithPath: a[2]))
  guard let jpg = NSBitmapImageRep(cgImage: zeichne(896, vergroessern: false)).representation(using: .jpeg, properties: [.compressionFactor: 0.85]) else { ende("JPEG fehlgeschlagen") }
  try jpg.write(to: URL(fileURLWithPath: a[3]))
  let r = VNRecognizeTextRequest(); r.recognitionLevel = .accurate; r.recognitionLanguages = ["de-DE", "en-US"]; r.usesLanguageCorrection = false
  try VNImageRequestHandler(cgImage: zeichne(max(1800, min(2600, max(bw, bh))), vergroessern: true)).perform([r])
  let texte: [[String: Any]] = (r.results ?? []).compactMap { o in
    guard let t = o.topCandidates(1).first else { return nil }
    let b = o.boundingBox, W = Double(w), H = Double(h)
    return ["t": t.string, "x0": b.minX * W, "y0": (1 - b.maxY) * H, "x1": b.maxX * W, "y1": (1 - b.minY) * H]
  }
  FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject: ["w": w, "h": h, "texte": texte]))
} catch { ende("Lesen fehlgeschlagen: \(error.localizedDescription)") }

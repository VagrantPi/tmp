import Vision; import CoreImage; import Foundation
// cut <輸出資料夾> <圖…>：用 macOS 內建的主體去背
let a = CommandLine.arguments, ctx = CIContext()
for p in a[2...] {
  let u = URL(fileURLWithPath: p), h = VNImageRequestHandler(url: u), r = VNGenerateForegroundInstanceMaskRequest()
  do { try h.perform([r]); guard let o = r.results?.first else { print("無主體", p); continue }
    let b = try o.generateMaskedImage(ofInstances: o.allInstances, from: h, croppedToInstancesExtent: true)
    let out = URL(fileURLWithPath: a[1]).appendingPathComponent(u.deletingPathExtension().lastPathComponent + ".png")
    try ctx.writePNGRepresentation(of: CIImage(cvPixelBuffer: b), to: out, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    print(u.lastPathComponent, o.allInstances.count)
  } catch { print("錯誤", p, error) }
}

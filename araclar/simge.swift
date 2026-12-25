// simge.svg'den uygulama simgesi üretir: swift araclar/simge.swift simge.svg cikti.png
import AppKit
let a = CommandLine.arguments
let svg = try! String(contentsOfFile: a[1], encoding: .utf8).replacingOccurrences(of: " rx=\"28\"", with: "") // iOS köşeleri kendi yuvarlar
let img = NSImage(data: svg.data(using: .utf8)!)!
let ctx = CGContext(data: nil, width: 1024, height: 1024, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
img.draw(in: NSRect(x: 0, y: 0, width: 1024, height: 1024))
try! NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]))

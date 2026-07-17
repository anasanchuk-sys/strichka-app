import AppKit

guard CommandLine.arguments.count == 2 else {
    fputs("Usage: make-app-icon.swift OUTPUT.png\n", stderr)
    exit(1)
}

let size = 1024
guard let bitmap = NSBitmapImageRep(
    bitmapDataPlanes: nil,
    pixelsWide: size,
    pixelsHigh: size,
    bitsPerSample: 8,
    samplesPerPixel: 4,
    hasAlpha: true,
    isPlanar: false,
    colorSpaceName: .deviceRGB,
    bytesPerRow: 0,
    bitsPerPixel: 0
) else {
    fatalError("Unable to create icon canvas")
}

NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
NSGraphicsContext.current?.imageInterpolation = .high

let canvas = NSRect(x: 0, y: 0, width: size, height: size)
NSColor(calibratedRed: 245 / 255, green: 242 / 255, blue: 234 / 255, alpha: 1).setFill()
canvas.fill()

let tile = NSBezierPath(
    roundedRect: NSRect(x: 112, y: 112, width: 800, height: 800),
    xRadius: 224,
    yRadius: 224
)
NSColor(calibratedRed: 1, green: 254 / 255, blue: 250 / 255, alpha: 1).setFill()
tile.fill()

let accent = NSColor(calibratedRed: 35 / 255, green: 99 / 255, blue: 77 / 255, alpha: 1)

let upperRibbon = NSBezierPath()
upperRibbon.move(to: NSPoint(x: 246, y: 635))
upperRibbon.curve(
    to: NSPoint(x: 786, y: 708),
    controlPoint1: NSPoint(x: 414, y: 620),
    controlPoint2: NSPoint(x: 616, y: 741)
)
upperRibbon.lineWidth = 82
upperRibbon.lineCapStyle = .round
accent.setStroke()
upperRibbon.stroke()

let lowerRibbon = NSBezierPath()
lowerRibbon.move(to: NSPoint(x: 360, y: 405))
lowerRibbon.curve(
    to: NSPoint(x: 790, y: 329),
    controlPoint1: NSPoint(x: 500, y: 445),
    controlPoint2: NSPoint(x: 650, y: 295)
)
lowerRibbon.lineWidth = 82
lowerRibbon.lineCapStyle = .round
accent.setStroke()
lowerRibbon.stroke()

NSGraphicsContext.restoreGraphicsState()

guard let png = bitmap.representation(using: .png, properties: [:]) else {
    fatalError("Unable to encode icon")
}

try png.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))

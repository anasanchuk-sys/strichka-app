import AppKit
import CoreImage
import Vision

guard CommandLine.arguments.count == 3 else {
    fputs("Usage: make-qr.swift URL OUTPUT.png\n", stderr)
    exit(1)
}

let payload = CommandLine.arguments[1]
let outputPath = CommandLine.arguments[2]
let canvasSize = 1024
let quietZone = 112

guard let generator = CIFilter(name: "CIQRCodeGenerator") else {
    fatalError("QR generator is unavailable")
}
generator.setValue(Data(payload.utf8), forKey: "inputMessage")
generator.setValue("H", forKey: "inputCorrectionLevel")

guard let rawCode = generator.outputImage,
      let falseColor = CIFilter(name: "CIFalseColor") else {
    fatalError("Unable to create QR code")
}

falseColor.setValue(rawCode, forKey: kCIInputImageKey)
falseColor.setValue(CIColor(red: 23 / 255, green: 35 / 255, blue: 29 / 255), forKey: "inputColor0")
falseColor.setValue(CIColor(red: 1, green: 254 / 255, blue: 250 / 255), forKey: "inputColor1")

guard let coloredCode = falseColor.outputImage else {
    fatalError("Unable to color QR code")
}

let availableSize = CGFloat(canvasSize - quietZone * 2)
let scale = floor(availableSize / max(coloredCode.extent.width, coloredCode.extent.height))
let scaledCode = coloredCode.transformed(by: CGAffineTransform(scaleX: scale, y: scale))
let translatedCode = scaledCode.transformed(by: CGAffineTransform(
    translationX: (CGFloat(canvasSize) - scaledCode.extent.width) / 2 - scaledCode.extent.minX,
    y: (CGFloat(canvasSize) - scaledCode.extent.height) / 2 - scaledCode.extent.minY
))

let canvas = CGRect(x: 0, y: 0, width: canvasSize, height: canvasSize)
let background = CIImage(color: CIColor(red: 1, green: 254 / 255, blue: 250 / 255)).cropped(to: canvas)
let finalImage = translatedCode.composited(over: background)
let context = CIContext(options: [.useSoftwareRenderer: false])

guard let cgImage = context.createCGImage(finalImage, from: canvas) else {
    fatalError("Unable to render QR code")
}

let bitmap = NSBitmapImageRep(cgImage: cgImage)
guard let png = bitmap.representation(using: .png, properties: [:]) else {
    fatalError("Unable to encode QR code")
}
try png.write(to: URL(fileURLWithPath: outputPath))

let request = VNDetectBarcodesRequest()
let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
try handler.perform([request])
let decoded = request.results?.compactMap(\.payloadStringValue).first
guard decoded == payload else {
    fatalError("QR verification failed")
}

print("Verified QR payload: \(decoded ?? "")")

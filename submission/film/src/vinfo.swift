import AVFoundation
import AppKit
// vinfo <movie> [time_s out.png ...] : prints duration, size, fps; writes frames at the given times
let a = CommandLine.arguments
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let sem = DispatchSemaphore(value: 0)
Task {
  do {
    let dur = try await asset.load(.duration)
    let tracks = try await asset.loadTracks(withMediaType: .video)
    if let t = tracks.first {
      let sz = try await t.load(.naturalSize); let fps = try await t.load(.nominalFrameRate)
      let n = try await t.load(.timeRange)
      print(String(format: "duration=%.3f size=%dx%d fps=%.2f track=%.3f", CMTimeGetSeconds(dur), Int(sz.width), Int(sz.height), fps, CMTimeGetSeconds(n.duration)))
    } else { print(String(format: "duration=%.3f (no video)", CMTimeGetSeconds(dur))) }
    let gen = AVAssetImageGenerator(asset: asset); gen.appliesPreferredTrackTransform = true
    gen.requestedTimeToleranceBefore = .zero; gen.requestedTimeToleranceAfter = .zero
    var i = 2
    while i + 1 < a.count {
      let tm = CMTime(seconds: Double(a[i])!, preferredTimescale: 600)
      let (img, _) = try await gen.image(at: tm)
      let rep = NSBitmapImageRep(cgImage: img)
      try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[i+1]))
      print("frame \(a[i]) -> \(a[i+1]) \(img.width)x\(img.height)")
      i += 2
    }
  } catch { print("error: \(error)") }
  sem.signal()
}
sem.wait()

import Foundation
import ScreenCaptureKit
import AVFoundation
import CoreMedia
import AppKit

// winrec <cgWindowID> <out.mov> [maxSeconds=600]
// Records ONE window (even when it is behind other windows) without the mouse pointer, at up to 30 fps, H.264.
// Stops on SIGINT/SIGTERM, when <out.mov>.stop exists, or after maxSeconds. Prints "STARTED <epoch>" when the first
// frame is written and "STOPPED <frames> <seconds>" at the end. Each frame's capture time is relative to STARTED.
let args = CommandLine.arguments
guard args.count >= 3, let wid = UInt32(args[1]) else { print("usage: winrec <windowID> <out.mov> [maxSeconds]"); exit(2) }
let outURL = URL(fileURLWithPath: args[2])
let maxSeconds = args.count > 3 ? Double(args[3])! : 600
try? FileManager.default.removeItem(at: outURL)
let stopFile = args[2] + ".stop"; try? FileManager.default.removeItem(atPath: stopFile)

final class Recorder: NSObject, SCStreamOutput, SCStreamDelegate {
  var writer: AVAssetWriter!; var input: AVAssetWriterInput!; var adaptor: AVAssetWriterInputPixelBufferAdaptor!
  var started = false; var t0 = CMTime.zero; var frames = 0; var lastPTS = CMTime.zero
  let q = DispatchQueue(label: "rec"); var stream: SCStream?; var finished = false
  func setup(w: Int, h: Int) throws {
    writer = try AVAssetWriter(outputURL: outURL, fileType: .mov)
    let settings: [String: Any] = [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
      AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 40_000_000, AVVideoMaxKeyFrameIntervalKey: 60,
                                        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel]]
    input = AVAssetWriterInput(mediaType: .video, outputSettings: settings); input.expectsMediaDataInRealTime = true
    adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: nil)
    writer.add(input)
  }
  func stream(_ s: SCStream, didOutputSampleBuffer sb: CMSampleBuffer, of type: SCStreamOutputType) {
    guard type == .screen, !finished, sb.isValid,
          let att = CMSampleBufferGetSampleAttachmentsArray(sb, createIfNecessary: false) as? [[SCStreamFrameInfo: Any]],
          let raw = att.first?[.status] as? Int, let st = SCFrameStatus(rawValue: raw), st == .complete,
          let pb = CMSampleBufferGetImageBuffer(sb) else { return }
    let pts = CMSampleBufferGetPresentationTimeStamp(sb)
    if !started {
      writer.startWriting(); writer.startSession(atSourceTime: pts); t0 = pts; started = true
      print(String(format: "STARTED %.3f", Date().timeIntervalSince1970)); fflush(stdout)
    }
    if pts <= lastPTS { return }
    if input.isReadyForMoreMediaData { if adaptor.append(pb, withPresentationTime: pts) { frames += 1; lastPTS = pts } }
  }
  func stream(_ s: SCStream, didStopWithError e: Error) { print("stream error: \(e)"); finish() }
  func finish() {
    q.sync {
      if finished { return }; finished = true
      let secs = CMTimeGetSeconds(CMTimeSubtract(lastPTS, t0))
      if started {
        // Hold the last frame a little, so the movie does not end on the previous frame's time.
        input.markAsFinished(); let sem = DispatchSemaphore(value: 0)
        writer.endSession(atSourceTime: CMTimeAdd(lastPTS, CMTime(value: 1, timescale: 30)))
        writer.finishWriting { sem.signal() }; sem.wait()
      }
      print(String(format: "STOPPED %d %.3f %@", frames, secs, writer?.status == .completed ? "ok" : "status=\(writer?.status.rawValue ?? -1) \(String(describing: writer?.error))")); fflush(stdout)
    }
  }
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
_ = CGMainDisplayID()
let rec = Recorder()
let done = DispatchSemaphore(value: 0)
Task {
  do {
    let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: false)
    guard let win = content.windows.first(where: { $0.windowID == wid }) else { print("window \(wid) not found"); exit(1) }
    let filter = SCContentFilter(desktopIndependentWindow: win)
    let cfg = SCStreamConfiguration()
    let scale = 2.0
    cfg.width = Int(win.frame.width * scale); cfg.height = Int(win.frame.height * scale)
    cfg.showsCursor = false
    cfg.minimumFrameInterval = CMTime(value: 1, timescale: 30)
    cfg.queueDepth = 6
    cfg.pixelFormat = kCVPixelFormatType_32BGRA
    if #available(macOS 14.0, *) { cfg.ignoreShadowsSingleWindow = true }
    print("window \(wid) frame \(win.frame) -> \(cfg.width)x\(cfg.height)"); fflush(stdout)
    try rec.setup(w: cfg.width, h: cfg.height)
    let stream = SCStream(filter: filter, configuration: cfg, delegate: rec)
    try stream.addStreamOutput(rec, type: .screen, sampleHandlerQueue: rec.q)
    try await stream.startCapture(); rec.stream = stream
    let begin = Date()
    while Date().timeIntervalSince(begin) < maxSeconds && !FileManager.default.fileExists(atPath: stopFile) && !stopFlag {
      try await Task.sleep(nanoseconds: 100_000_000)
    }
    try? await stream.stopCapture()
    rec.finish(); try? FileManager.default.removeItem(atPath: stopFile)
  } catch { print("error: \(error)") }
  done.signal()
}
var stopFlag = false
signal(SIGINT, SIG_IGN); signal(SIGTERM, SIG_IGN)
let s1 = DispatchSource.makeSignalSource(signal: SIGINT, queue: .main); s1.setEventHandler { stopFlag = true }; s1.resume()
let s2 = DispatchSource.makeSignalSource(signal: SIGTERM, queue: .main); s2.setEventHandler { stopFlag = true }; s2.resume()
DispatchQueue.global().async { done.wait(); exit(0) }
dispatchMain()

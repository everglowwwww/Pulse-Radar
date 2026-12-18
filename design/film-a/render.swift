// Offline renderer. All image layers are straight-alpha, device RGB.
import Foundation
import Metal
import MetalKit
import AppKit

let args=CommandLine.arguments
let width=Int(args[1])!, height=width*5/8
let first=Int(args[2])!, end=Int(args[3])!, strideFrames=Int(args[4])!, samples=Int(args[5])!
let dev=MTLCreateSystemDefaultDevice()!
let studio=ProcessInfo.processInfo.environment["PR_STUDIO"]=="1"
var src=try String(contentsOfFile:"design/film-a/watch.metal",encoding:.utf8)
if studio {
    src = "#define PR_STUDIO 1\n"+src+"\n"+(try String(contentsOfFile:"design/film-b/studio.metal",encoding:.utf8))
}
let library=try dev.makeLibrary(source:src,options:nil)
let pipeline=try dev.makeComputePipelineState(function:library.makeFunction(name:"camera")!)
let queue=dev.makeCommandQueue()!
let root="build/film-a/layers/"
var names=["dial","brand","axes","value","time","notice","mark","before","decimal","after","end"].map{root+$0+".png"}+["paper","edge"].map{"design/watch-v2/plates/"+$0+".png"}
if studio { names += ["drawing","arrow","pen"].map{"build/film-b/"+$0+".png"} }
let loader=MTKTextureLoader(device:dev)
let maps=try names.map{try loader.newTexture(URL:URL(fileURLWithPath:$0),options:[.SRGB:false,.origin:MTKTextureLoader.Origin.topLeft,.generateMipmaps:true])}
let paths=try Data(contentsOf:URL(fileURLWithPath:root+"curves.bin"))
let buf=paths.withUnsafeBytes{dev.makeBuffer(bytes:$0.baseAddress!,length:paths.count,options:.storageModeShared)!}
let size=width*height*4
let out=dev.makeBuffer(length:size,options:.storageModeShared)!
let start=Date()
let frames = args.count>6 ? args[6].split(separator:",").map{Int($0)!} : Array(stride(from:first,to:end,by:strideFrames))
for i in frames {
  autoreleasepool {
    let cb=queue.makeCommandBuffer()!
    let encoder=cb.makeComputeCommandEncoder()!
    var p=SIMD4<UInt32>(UInt32(width),UInt32(height),UInt32(i),UInt32(samples))
    encoder.setComputePipelineState(pipeline)
    encoder.setBytes(&p,length:16,index:0)
    encoder.setBuffer(out,offset:0,index:1)
    encoder.setBuffer(buf,offset:0,index:2)
    encoder.setTextures(maps,range:0..<maps.count)
    encoder.dispatchThreads(MTLSize(width:width,height:height,depth:1),threadsPerThreadgroup:MTLSize(width:16,height:8,depth:1))
    encoder.endEncoding()
    cb.commit()
    cb.waitUntilCompleted()
    if let err=cb.error{fatalError(err.localizedDescription)}
    FileHandle.standardOutput.write(Data(bytesNoCopy:out.contents(),count:size,deallocator:.none))
    if i%60==0 {FileHandle.standardError.write(Data("frame \(i), \(Int(Date().timeIntervalSince(start))) s\n".utf8))}
  }
}

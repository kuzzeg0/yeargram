// Pinned, local-only MP4 writer. No recap data leaves the device.
import {finalizeMp4Buffer} from './mp4-compatibility.js?v=mwyxtz9j';
const library=()=>import('./assets/vendor/mediabunny-1.66.4.js?v=mwyxtz9j');
const cancelled=()=>new DOMException('Отменено','AbortError');
const check=signal=>{if(signal?.aborted)throw cancelled();};

// Reuse a tiny AAC silence packet: Safari does not need an AudioEncoder.
export async function writeSilentAudio(source,{duration,signal,blob}={}){
  const m=await library();check(signal);
  if(!blob){const response=await fetch(new URL('./assets/audio/silence.mp4',import.meta.url),{signal});if(!response.ok)throw Error('Не удалось загрузить аудиодорожку.');blob=await response.blob();}
  const input=new m.Input({source:new m.BlobSource(blob),formats:m.ALL_FORMATS});
  try{
    const track=await input.getPrimaryAudioTrack();
    if(track?.codec!=='aac')throw Error('Не найдена аудиодорожка AAC.');
    const config=await track.getDecoderConfig();let silence;
    for await(const packet of new m.EncodedPacketSink(track).packets()){silence=packet;if(packet.timestamp>=.1)break;}
    if(!silence)throw Error('Аудиодорожка пуста.');
    const packetDuration=1024/config.sampleRate;
    for(let index=0;index<Math.ceil(duration/packetDuration);index++){
      check(signal);await source.add(silence.clone({timestamp:index*packetDuration,duration:packetDuration,sequenceNumber:index}),index===0?{decoderConfig:config}:undefined);
    }
    source.close();check(signal);
  }finally{input.dispose();}
}

export async function createMp4Encoder(canvas,{fps,duration,signal}){
  const m=await library();check(signal);
  const videoConfig={codec:'avc',quality:new m.Quality({bitrate:12000000}),fullCodecString:'avc1.42002a',keyFrameInterval:2,alpha:'discard'};
  const supported=await m.canEncodeVideo('avc',{...videoConfig,width:canvas.width,height:canvas.height,frameRate:fps});check(signal);
  if(!supported)return null;
  const target=new m.BufferTarget();
  const output=new m.Output({format:new m.Mp4OutputFormat({fastStart:'in-memory'}),target});
  const video=new m.CanvasSource(canvas,videoConfig),audio=new m.EncodedAudioPacketSource('aac');
  output.addVideoTrack(video,{frameRate:fps});output.addAudioTrack(audio);
  let finalized=false;
  const cancel=()=>output.cancel().catch(()=>{});
  signal?.addEventListener('abort',cancel,{once:true});
  try{
    await output.start();check(signal);
    await writeSilentAudio(audio,{duration,signal});check(signal);
  }catch(error){signal?.removeEventListener('abort',cancel);await cancel();throw error;}
  return{
    async addFrame(index){check(signal);await video.add(index/fps,1/fps,{keyFrame:index%(fps*2)===0});check(signal);},
    async finish(){
      try{check(signal);video.close();await output.finalize();check(signal);finalized=true;return new Blob([finalizeMp4Buffer(target.buffer)],{type:'video/mp4'});}
      finally{signal?.removeEventListener('abort',cancel);}
    },
    async dispose(){signal?.removeEventListener('abort',cancel);if(!finalized)await cancel();}
  };
}

// Older browsers can still record H.264/AAC. Repackage their recording into a
// normal fast-start MP4 instead of returning fragmented MediaRecorder output.
export async function finalizeBrowserMp4(blob,{signal}={}){
  const m=await library();check(signal);
  const input=new m.Input({source:new m.BlobSource(blob),formats:m.ALL_FORMATS});
  const target=new m.BufferTarget();
  const output=new m.Output({format:new m.Mp4OutputFormat({fastStart:'in-memory'}),target});
  let conversion;
  const cancel=()=>conversion?.cancel().catch(()=>{});
  signal?.addEventListener('abort',cancel,{once:true});
  try{
    const video=await input.getPrimaryVideoTrack(),audio=await input.getPrimaryAudioTrack();check(signal);
    if(video?.codec!=='avc'||audio?.codec!=='aac')throw Error('Для совместимого MP4 откройте сайт в свежей версии Chrome или Safari.');
    conversion=await m.Conversion.init({input,output});check(signal);
    if(!conversion.isValid||conversion.discardedTracks.length)throw Error('Не удалось собрать MP4 с видео и аудиодорожкой.');
    await conversion.execute();check(signal);
    return new Blob([finalizeMp4Buffer(target.buffer)],{type:'video/mp4'});
  }finally{signal?.removeEventListener('abort',cancel);input.dispose();}
}

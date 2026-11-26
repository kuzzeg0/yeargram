// Some hardware encoders report AVC level 4.0 even for 1080p60, whose
// macroblock rate needs level 4.2. Correct both copies of the SPS level.
export function finalizeMp4Buffer(buffer,{minimumAvcLevel=42}={}){
  const bytes=new Uint8Array(buffer),view=new DataView(buffer);
  let hasMoov=false,hasMdat=false,hasAvc=false;
  function walk(start,end){
    let offset=start;
    while(offset<end){
      if(end-offset<8)throw Error('MP4 содержит обрезанный заголовок.');
      let size=view.getUint32(offset),header=8;
      if(size===1){if(end-offset<16)throw Error('MP4 обрезан.');size=Number(view.getBigUint64(offset+8));header=16;}
      if(size===0)size=end-offset;
      if(!Number.isSafeInteger(size)||size<header||offset+size>end)throw Error('Некорректный размер блока MP4.');
      const type=String.fromCharCode(...bytes.subarray(offset+4,offset+8)),body=offset+header,limit=offset+size;
      if(type==='moof'||type==='mvex')throw Error('Нужен обычный MP4 без фрагментов.');
      if(type==='moov')hasMoov=true;if(type==='mdat')hasMdat=true;
      if(['moov','trak','mdia','minf','stbl'].includes(type))walk(body,limit);
      else if(type==='stsd'){if(limit-body<8)throw Error('MP4 обрезан.');walk(body+8,limit);}
      else if(type==='avc1'||type==='avc3'){if(limit-body<78)throw Error('MP4 обрезан.');walk(body+78,limit);}
      else if(type==='avcC'){
        if(limit-body<7)throw Error('MP4 не содержит настройки H.264.');
        bytes[body+3]=Math.max(bytes[body+3],minimumAvcLevel);
        let cursor=body+6;const count=bytes[body+5]&31;
        for(let i=0;i<count;i++){
          if(cursor+2>limit)throw Error('SPS обрезан.');const length=view.getUint16(cursor);cursor+=2;
          if(length<4||cursor+length>limit||(bytes[cursor]&31)!==7)throw Error('Некорректный SPS H.264.');
          bytes[cursor+3]=Math.max(bytes[cursor+3],minimumAvcLevel);cursor+=length;
        }
        if(!count)throw Error('SPS H.264 отсутствует.');hasAvc=true;
      }
      offset=limit;
    }
  }
  walk(0,bytes.length);
  if(!hasMoov||!hasMdat||!hasAvc)throw Error('MP4 не содержит видеодорожку H.264.');
  return buffer;
}
